# Amipets — Guía Completa para Exposición y Entendimiento del Proyecto

Esta guía explica de forma clara y directa cómo está construida la aplicación **Amipets**, qué hace cada carpeta, dónde vive la base de datos local, dónde está el backend en la nube, cómo se sincronizan sin internet y cómo funcionan las APIs y pantallas.

---

## 1. La idea general en 30 segundos

**Amipets** resuelve un problema real de muchas veterinarias que también tienen Pet Shop (tienda de mascotas): antes llevaban todo en cuadernos, Excel y mensajes de WhatsApp, lo que generaba pedidos perdidos, errores al calcular totales y bloqueo total cuando fallaba el internet.

Con Amipets:
1. Todo el equipo autenticado (el **Director Médico** y el personal de **Recepción**) trabaja sobre la **misma cola de atenciones clínicas y pedidos de tienda**.
2. La app funciona **aunque no haya internet** porque primero guarda todo dentro del celular (**SQLite**).
3. En cuanto regresa el internet, la app **se sincroniza sola con la nube (Firebase)** sin duplicar registros y comparte los cambios en tiempo real con el resto del equipo.
4. Además consulta **APIs externas** en tiempo real para el catálogo, el clima recomendado para mascotas y la guía ilustrada de razas de perros y gatos.

---

## 2. Las 4 Capas del Proyecto (Arquitectura Limpia explicada simple)

Todo el código fuente está dentro de la carpeta `src/` dividido en **4 capas**. Piensa en la aplicación como un **restaurante veterinario**:

| Capa | Carpeta | Analogía simple | Qué hace |
| :--- | :--- | :--- | :--- |
| **1. Dominio** | `src/domain/` | Los moldes y contratos del negocio | Define qué forma tienen los datos (qué campos tiene un Pedido, una Solicitud, un Usuario) y qué operaciones básicas existen. No sabe nada de pantallas, internet ni bases de datos. |
| **2. Aplicación** | `src/application/` | El manual de reglas y cálculos | Hace las operaciones del negocio: calcula totales, saca el IGV de la boleta, decide qué consejo de clima dar o define permisos según el rol. |
| **3. Infraestructura** | `src/infrastructure/` | La cocina, el almacén y los proveedores externos | Es la única capa que habla con el mundo técnico real: guarda en la base de datos **SQLite** del celular, se conecta a **Firebase** en la nube y consulta las **APIs REST** de internet. |
| **4. Presentación** | `src/presentation/` | El salón, la carta y la atención visual | Es todo lo que el usuario ve y toca: pantallas, botones, formularios, tarjetas, modales, colores, animaciones y la navegación entre pantallas. |

---

### Capa 1: `src/domain/` (Los moldes y contratos)

Es el corazón del proyecto. Aquí no hay nada visual ni dependencias externas; solo definiciones limpias de nuestros datos en TypeScript:

#### Carpeta `src/domain/models/` (Los moldes de datos)
- `request.ts`: define qué es una **Solicitud clínica** (`VeterinaryRequest`: mascota, especie, raza, tutor, teléfono, servicio, prioridad `URGENTE/ALTA/MEDIA/BAJA`, estado `PENDIENTE/EN_ATENCION/FINALIZADO`, operador que atendió y estado de sincronización). También define los precios por defecto del tarifario y preferencias de alerta.
- `order.ts`: define qué es un **Pedido de tienda** (`PetOrder`: cliente, producto, SKU, marca, categoría `ALIMENTO/ACCESORIOS/ROPA/JUGUETES`, cantidad, precio, mascota opcional, boleta/comprobante, estado `PENDIENTE/EN_PROCESO/ENTREGADO/CANCELADO`, autor y estado de sincronización).
- `product.ts`: define la estructura de un **Producto del catálogo** (`CatalogProduct`: id, título, marca, categoría, precio, stock, SKU, especie objetivo y foto).
- `user.ts`: define el **Perfil del usuario y la sesión** (`AuthSession`, `StaffUser`: nombre, correo, rol `ADMIN` o recepción, cargo y turno).
- `weather.ts`: define los datos del **Clima** (`WeatherData`: ciudad, temperatura, sensación térmica, humedad, viento, índice UV) y las recomendaciones generadas (`PetWeatherAdvice`).
- `breed.ts`: define la ficha de una **Raza de perro o gato** (`PetBreed`: nombre, origen, pelaje, esperanza de vida, peso, altura, temperamento, nivel de energía/grooming, foto).

#### Carpeta `src/domain/repositories/` (Los contratos de guardado)
- `IOrderRepository.ts` e `IRequestRepository.ts`: son las "reglas escritas" que dicen qué métodos debe cumplir quien guarde pedidos o solicitudes (`getAll`, `create`, `update`, `delete`, etc.), sin importar si por debajo se usa SQLite u otra base de datos.

---

### Capa 2: `src/application/` (Las reglas y cálculos del negocio)

Toma los moldes del Dominio y aplica la lógica que necesita la veterinaria, sin depender de botones ni de Firebase:

#### Carpeta `src/application/services/`
- `authService.ts`: gestiona las reglas del equipo clínico: identifica si un usuario es el Administrador / Director Médico (`admin@amipets.pe`), construye su nombre completo con título (`Dr. Carlos Herrera`) o saludo corto (`Dr. Carlos`) y valida datos básicos de perfil.
- `orderService.ts`: ordena pedidos, filtra por búsqueda/estado/categoría, calcula el total (`cantidad * precio`), suma totales activos y calcula **cuánto stock ya está comprometido** por pedidos existentes para restarlo en el catálogo.
- `receiptService.ts`: genera códigos correlativos únicos de **Boleta de Venta** (`B001-XXXX`), guarda los datos dentro de un enlace estructurado (`amipets://boleta?...`), los vuelve a leer para mostrarlos en la tarjeta y calcula el desglose tributario (**Op. Gravada**, **I.G.V. 18%** y **Total**).
- `requestService.ts`: filtra, ordena por prioridad médica y fecha de llegada, y cuenta solicitudes pendientes, en atención o urgentes.
- `weatherAdviceService.ts`: contiene las coordenadas de las 6 ciudades de Perú (`Lima`, `Arequipa`, `Trujillo`, `Cusco`, `Piura`, `Chiclayo`) y traduce el código numérico del clima (`weatherCode`), la temperatura, la humedad y la radiación UV en recomendaciones prácticas y generales para mascotas (**Paseos y salidas** y **Baño y grooming**).

#### Carpeta `src/application/utils/`
- `id.ts`: genera identificadores únicos determinísticos para pedidos y solicitudes nuevos, evitando que dos dispositivos creen el mismo ID sin internet.

---

### Capa 3: `src/infrastructure/` (Base de datos local, Firebase y APIs externas)

Aquí es donde ocurre todo el trabajo pesado de almacenamiento y conexión a internet. Se divide en 3 subcarpetas:

#### Subcarpeta A: `src/infrastructure/database/` (La base de datos local)
- `sqlite.ts`: abre y prepara la base de datos local **`amipets_store.db`** dentro del teléfono usando `expo-sqlite`. Crea las **4 tablas** (`users`, `orders`, `requests`, `user_settings`), actualiza columnas nuevas automáticamente si la app ya existía instalada, y si abres el proyecto en un navegador Web cambia automáticamente a `localStorage` para no fallar.

#### Subcarpeta B: `src/infrastructure/repositories/` (Quién lee y escribe en SQLite)
Cada archivo se encarga exclusivamente de hacer el **CRUD local** (Crear, Leer, Actualizar y Borrar) de su tabla en SQLite y controlar qué falta subir a la nube:
- `SqliteUserRepository.ts`: guarda y consulta el directorio del equipo clínico (`users`) para mostrarlo rápido incluso sin internet.
- `SqliteOrderRepository.ts`: hace todo el CRUD local de pedidos (`orders`), marca como `PENDING` los cambios hechos sin red, aplica borrado lógico (`deletedAt`) para avisar luego a la nube antes de borrarlo del todo, y reconcilia los cambios que llegan desde Firestore.
- `SqliteRequestRepository.ts`: hace exactamente lo mismo para las solicitudes médicas (`requests`).
- `SqliteSettingsRepository.ts`: guarda el tarifario oficial, las preferencias de alerta y los avisos marcados como leídos (`user_settings`) por usuario.

#### Subcarpeta C: `src/infrastructure/services/` (Conexión a Firebase y APIs REST)
1. **Conexión con la nube (Backend Firebase):**
   - `firebaseConfig.ts`: inicializa Firebase (proyecto `amipets-d469c`), conecta `Authentication` (recordando la sesión en `AsyncStorage` al cerrar la app) y `Firestore`.
   - `firebaseOrderSyncService.ts`: sube pedidos pendientes a la colección `orders` de Firestore, elimina en Firestore los borrados localmente, y mantiene un oyente en vivo (`onSnapshot`) para traer pedidos nuevos o editados por otros compañeros al instante.
   - `firebaseRequestSyncService.ts`: sincroniza las solicitudes médicas (`requests`), las preferencias personales (`user_settings/{uid}`) y el tarifario oficial compartido de toda la clínica (`clinic_settings/main`).
2. **Consumo de APIs REST externas:**
   - `catalogApiService.ts`: consulta la API pública de DummyJSON y mapea los 24 productos al catálogo real veterinario de Perú con imágenes locales en `assets/products/`.
   - `weatherApiService.ts`: consulta en vivo la API meteorológica `Open-Meteo` por ciudad y guarda caché por ciudad en `AsyncStorage` por si luego te quedas sin señal.
   - `breedsApiService.ts`: consulta `Dog API v2` (fichas de perros), `Dog CEO` (listado completo + fotos individuales de razas) y `TheCatAPI` con respaldo automático de `CatFact Ninja` (fichas y fotos de gatos). Además cachea las fotos de razas para mostrarlas en las tarjetas de pacientes.

---

### Capa 4: `src/presentation/` (Todo lo que ve y usa el usuario)

Se apoya en las 3 capas anteriores y se organiza en 6 subcarpetas:

1. **`src/presentation/context/` (El puente de datos en tiempo real):**
   - `AuthContext.tsx`: maneja el inicio de sesión, registro, cierre de sesión, carga la lista del **Equipo clínico** y define si el usuario es Administrador (`isAdmin`).
   - `RequestsProvider.tsx` y `RequestsContext.ts`: combinan SQLite + Firestore + `NetInfo` (detector de red) para todas las solicitudes médicas, el tarifario y las preferencias.
   - `OrdersContext.tsx`: combina SQLite + Firestore + `NetInfo` para todos los pedidos y sus boletas.
   - `CatalogContext.tsx`: carga los 24 productos desde `catalogApiService.ts` y resta en tiempo real las unidades ya vendidas en `OrdersContext` para calcular el stock real disponible.
   - `ToastContext.tsx`: muestra los avisos flotantes animados arriba de la pantalla (éxito, error o información).

2. **`src/presentation/navigation/` (Los mapas de navegación):**
   - `RootNavigator.tsx`: decide si mostrar el flujo de acceso (`Welcome` / `Register`) o la app principal (`Main` + pantallas de detalle, formularios, calendario y guía de razas).
   - `MainTabs.tsx`: arma las 5 pestañas inferiores y calcula los numeritos (badges) en vivo para **Clínica** (solicitudes activas) y **Pedidos** (pedidos pendientes o en proceso).
   - `AnimatedTabBar.tsx`: barra inferior personalizada con cápsula verde que se desliza suavemente hacia el ícono activo y un ligero rebote.
   - `types.ts`: define los nombres y parámetros permitidos de cada pantalla.

3. **`src/presentation/screens/` (Las 13 pantallas de la app):**
   - Acceso: `WelcomeScreen.tsx` (login) y `RegisterScreen.tsx` (crear cuenta).
   - Pestaña Inicio: `HomeScreen.tsx` (resumen del día, clima, accesos rápidos y actividad reciente).
   - Pestaña Clínica: `RequestsScreen.tsx` (lista con filtros), `CreateRequestScreen.tsx` (formulario con selector de razas), `RequestDetailScreen.tsx` (ficha, cambio de estado/prioridad, WhatsApp/Llamar).
   - Pestaña Pedidos: `OrdersScreen.tsx` (lista con filtros y total activo), `CreateOrderScreen.tsx` (elegir producto, calcular total y generar boleta), `OrderDetailScreen.tsx` (detalle, cambio de estado, boleta y WhatsApp).
   - Pestaña Catálogo: `CatalogScreen.tsx` (catálogo Pet Shop con búsqueda, filtros y stock dinámico).
   - Herramientas desde Inicio/Clínica: `CalendarScreen.tsx` (calendario mensual de citas) y `BreedGuideScreen.tsx` (guía ilustrada de perros y gatos).
   - Pestaña Ajustes: `SettingsScreen.tsx` (perfil, equipo clínico, pacientes recientes, tarifario editable para Director Médico, datos de sede y cierre de sesión).

4. **`src/presentation/components/` (Piezas visuales reutilizables):**
   - Tarjetas y datos: `RequestCard.tsx`, `OrderCard.tsx`, `PetAvatar.tsx` (muestra foto de la raza elegida o foto por defecto de la especie), `PaymentReceiptCard.tsx` (boleta digital + modal + envío por WhatsApp), `WeatherPetCard.tsx` (cápsula y modal de clima).
   - Modales y controles: `BreedPickerModal.tsx`, `CatalogPickerModal.tsx`, `ConfirmDialog.tsx`, `FilterTabs.tsx`, `SearchBar.tsx`, `FormField.tsx`, `PrimaryButton.tsx`, `IconButton.tsx`, `IconTile.tsx`, `Chips.tsx`, `ScreenHeader.tsx`, `SectionHeader.tsx`, `EmptyState.tsx`.
   - Acabado visual y animaciones: `PawBackdrop.tsx` (huellas de fondo), `Skeleton.tsx` (tarjetas de carga con brillo), `FadeInView.tsx`, `PressableScale.tsx`, `PulseView.tsx`.

5. **`src/presentation/theme/` (Identidad visual):**
   - `colors.ts` (paleta crema cálido `#FAF6EF` + verde salvia `#1F6F5C` + acento tienda `#B8652A`), `typography.ts` (`Poppins` y `Caveat`) e `index.ts` (espaciados, bordes y sombras).

6. **`src/presentation/store/` y `src/presentation/utils/`:**
   - `store/`: (`actions.ts`, `initialState.ts`, `requestsReducer.ts`) maneja el estado en memoria de la lista de solicitudes.
   - `utils/`: formateo de fechas (`date.ts`), validaciones (`validation.ts`), etiquetas/íconos de estados (`requestMeta.ts`, `orderMeta.ts`), utilidades de solicitudes (`requests.ts`) y transiciones suaves al filtrar listas (`layoutAnimation.ts`).

---

### Cómo convergen las 4 capas en una acción real (Ejemplo: "Guardar pedido")

1. **Presentación (`CreateOrderScreen.tsx`):** El usuario elige un producto, ingresa al cliente, genera la boleta y toca **Guardar pedido**. La pantalla llama a `createOrder()` de `OrdersContext.tsx`.
2. **Aplicación (`orderService.ts` + `receiptService.ts` + `id.ts`):** Se crea un ID único, se calcula el total exacto y se empaquetan los datos de la boleta con IGV 18%.
3. **Dominio (`order.ts` + `IOrderRepository.ts`):** El objeto creado cumple exactamente el molde `PetOrder`.
4. **Infraestructura (`SqliteOrderRepository.ts` → `sqlite.ts` → `firebaseOrderSyncService.ts`):**
   - Primero se guarda en **SQLite** en el teléfono (el usuario ve su pedido en milisegundos, haya o no internet).
   - Si hay internet, `firebaseOrderSyncService.ts` lo sube inmediatamente a **Cloud Firestore** (`setDoc`), marca el registro local como `SYNCED`, y el resto del personal conectado lo recibe al instante en su pantalla.

---

## 3. ¿Dónde está configurada la base de datos SQLite local?

- **Archivo principal:** `src/infrastructure/database/sqlite.ts`
- **Nombre de la base de datos en el celular:** `amipets_store.db`
- **Qué tablas crea al iniciar la app:**
  1. `users`: guarda los usuarios del equipo clínico.
  2. `orders`: guarda todos los pedidos, cliente, producto, precio, comprobante, quién lo atendió y columnas de control (`syncStatus`, `syncedAt`, `updatedAt`, `deletedAt`).
  3. `requests`: guarda todas las solicitudes médicas, especie, raza, prioridad, estado y columnas de control de sincronización.
  4. `user_settings`: guarda precios, preferencias de alertas y notificaciones leídas.
- **Cómo se opera sobre esa base de datos:** A través de los 4 archivos de `src/infrastructure/repositories/` (`SqliteUserRepository.ts`, `SqliteOrderRepository.ts`, `SqliteRequestRepository.ts`, `SqliteSettingsRepository.ts`). Cada vez que creas, editas, lees o eliminas algo en la app, estos archivos ejecutan consultas SQL (`INSERT`, `SELECT`, `UPDATE`, `DELETE`) directamente en `amipets_store.db`.
- **Migración inteligente:** Además de crear las tablas, `sqlite.ts` verifica si faltan columnas de versiones anteriores y las añade automáticamente sin borrar los datos del usuario. Y si la app se abre en navegador Web (donde no existe SQLite nativo), usa `localStorage` como respaldo transparente.

---

## 4. ¿Dónde está configurado Firebase (Nuestro Backend)?

Nosotros usamos **Firebase** como backend en la nube (proyecto `amipets-d469c`). Sus archivos de configuración son:

1. **`src/infrastructure/services/firebaseConfig.ts` (El corazón de la conexión):**
   - Aquí se lee la configuración del proyecto (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`).
   - Primero intenta leer las variables del archivo `.env`, y si alguien acaba de clonar el proyecto sin crear `.env`, tiene un respaldo seguro (`DEFAULT_FIREBASE_CONFIG`) para que la app funcione de inmediato.
   - Inicializa **`firebaseAuth`** usando `AsyncStorage` para que tu sesión quede abierta aunque cierres la app.
   - Inicializa **`firestoreDb`** para leer y escribir en Cloud Firestore.
2. **`.env`, `.env.example` y `eas.json`:** guardan las variables públicas de entorno `EXPO_PUBLIC_FIREBASE_*` tanto en local como para compilaciones remotas en Expo EAS.
3. **`firestore.rules` (Las reglas de seguridad en la nube):**
   - Archivo desplegado directamente en Firebase (`amipets-d469c`).
   - Garantiza que **solo el personal que inició sesión** pueda leer o registrar pedidos, solicitudes y usuarios.
   - Protege que **solo el Director Médico (`ADMIN`)** pueda editar el tarifario oficial (`clinic_settings/main`) o eliminar registros de otros usuarios.
   - Valida que ningún registro entre con campos vacíos, precios negativos o datos corruptos.
4. **`firebase.json`, `.firebaserc` y `firestore.indexes.json`:** archivos de configuración de Firebase CLI que vinculan el proyecto `amipets-d469c`.

---

## 5. ¿Dónde y cómo se enlazan SQLite y Firebase para sincronizarse?

La sincronización funciona mediante **dos piezas clave** que trabajan juntas:

### Pieza 1: Los servicios de enlace en Infraestructura
- **`src/infrastructure/services/firebaseOrderSyncService.ts`** (para Pedidos)
- **`src/infrastructure/services/firebaseRequestSyncService.ts`** (para Solicitudes, Tarifario y Ajustes)

Qué hace cada uno internamente:
1. **`push...ToFirestore`**: toma los registros que en SQLite dicen `syncStatus = 'PENDING'` y los envía a Cloud Firestore usando exactamente su mismo `id` (`setDoc(..., { merge: true })`). Por eso **nunca se duplican**.
2. **`delete...FromFirestore`**: busca registros que el usuario eliminó sin internet (en SQLite quedan temporalmente marcados con fecha `deletedAt`), los borra de Firestore y luego termina de borrarlos de SQLite.
3. **`subscribe...Snapshot` (`onSnapshot`)**: abre una conexión en tiempo real con Firestore. Apenas un compañero crea, cambia de estado o borra un pedido o solicitud en otro celular, Firebase avisa y SQLite se actualiza solo en segundos.

### Pieza 2: Los vigilantes de red en Presentación (Contextos)
- **`src/presentation/context/OrdersContext.tsx`**
- **`src/presentation/context/RequestsProvider.tsx`**
- **`src/presentation/context/AuthContext.tsx`**

Qué hacen:
1. Escuchan constantemente el estado del internet mediante **`NetInfo`** (`@react-native-community/netinfo`).
2. **Escenario SIN internet (Modo Avión):**
   - Creas o editas un pedido o solicitud.
   - El contexto lo guarda al instante en **SQLite** marcado como `PENDING`. La pantalla se actualiza de inmediato sin bloqueos.
3. **Cuando REGRESA el internet:**
   - `NetInfo` dispara un evento automático (`!prevOnline && online`).
   - Sin que tengas que tocar ningún botón, el contexto llama a `syncNow(true)` / `syncRequestsNow(true)`, sube todo lo pendiente a Firebase, limpia el marcador `PENDING` a `SYNCED` y actualiza los demás teléfonos conectados.

---

## 6. Las APIs y la duda clave: ¿Catálogo vs. CRUD?

Si un profesor te pregunta: *"¿Dónde está su CRUD y cómo funciona el catálogo con APIs?"*, la respuesta clara y honesta es:

### 1. ¿El catálogo es nuestro CRUD?
**No.** El catálogo de productos es una **consulta REST de lectura (`GET`)** a un servicio externo, que luego **alimenta** a nuestro CRUD real de pedidos:
- **Nuestro CRUD propio (Crear, Leer, Actualizar y Eliminar)** está en **Pedidos**, **Solicitudes Clínicas**, **Usuarios** y **Ajustes/Tarifario**, funcionando sobre **SQLite + Cloud Firestore**.
- **El Catálogo (`CatalogScreen.tsx` + `catalogApiService.ts`):**
  - Hace un `GET` real a `https://dummyjson.com/products?limit=24` con límite de tiempo (`10s`) y manejo de error/reintento.
  - Como DummyJSON devuelve productos genéricos en inglés (como perfumes o laptops), nuestra capa de infraestructura **valida la respuesta HTTP** y transforma esos 24 espacios en **24 productos veterinarios reales de Perú** (Canbo, Royal Canin, Hill's, Churu, Zee.Dog, KONG, con fotos propias en `assets/products/`, SKU y precios en soles).
  - Luego, `CatalogContext.tsx` conecta ese catálogo con nuestro CRUD de **Pedidos**: cada vez que vendes unidades de un producto en SQLite/Firestore, **el stock del catálogo baja en tiempo real**.

### 2. Resumen de las 5 APIs externas REST integradas

| Qué hace | API Externa | Dónde está en el código | Cómo se muestra en pantalla |
| :--- | :--- | :--- | :--- |
| **Catálogo Pet Shop** | `dummyjson.com/products?limit=24` | `catalogApiService.ts` → `CatalogContext.tsx` | Pestaña **Catálogo** (`CatalogScreen.tsx`) y selector rápido al crear pedido (`CatalogPickerModal.tsx`). |
| **Clima para mascotas** | `api.open-meteo.com/v1/forecast` | `weatherApiService.ts` → `weatherAdviceService.ts` | Cápsula superior en **Inicio** (`HomeScreen.tsx`) y panel detallado (`WeatherPetCard.tsx`) con recomendaciones para 6 ciudades de Perú. |
| **Guía de razas (Perros)** | `dogapi.dog/api/v2/breeds` | `breedsApiService.ts` | Pantalla **Guía de razas -> Perros** (`BreedGuideScreen.tsx`): paginación, fotos, peso, vida, pelaje, energía e hipoalergénico. |
| **Selector y fotos de perros** | `dog.ceo/api/breeds/list/all` y `/images` | `breedsApiService.ts` → `BreedPickerModal.tsx` | Lista rápida de razas al crear solicitud (`CreateRequestScreen.tsx`) y descarga de foto real de esa raza para `PetAvatar.tsx`. |
| **Guía y selector (Gatos)** | `api.thecatapi.com/v1/breeds` *(respaldo: `catfact.ninja/breeds`)* | `breedsApiService.ts` | Pantalla **Guía de razas -> Gatos** (`BreedGuideScreen.tsx`) y selector (`BreedPickerModal.tsx`): 107 razas, fotos propias en `cdn2.thecatapi.com`, altura, peso, vida y temperamento. |
| **Mensajería directa** | `https://wa.me/...` | `PaymentReceiptCard.tsx`, `OrderDetailScreen.tsx`, `RequestDetailScreen.tsx` | Abre WhatsApp con mensaje precargado para enviar boletas o avisar al dueño de la mascota. |

---

## 7. ¿Dónde arranca la app y cómo se renderizan las pantallas?

El punto de entrada es **`App.tsx`** en la raíz del proyecto:

1. **Carga tipografías** (`Poppins` para lectura limpia y `Caveat` para acentos manuscritos).
2. **Monta los proveedores globales en orden:**
   - `SafeAreaProvider` (márgenes seguros de cámara y barra de gestos)
   - `ToastProvider` (mensajes flotantes)
   - `AuthProvider` (sesión y equipo clínico)
   - `RequestsProvider` (solicitudes, tarifario y alertas)
   - `OrdersProvider` (pedidos y boletas)
   - `CatalogProvider` (productos y stock en vivo)
3. **Entrega el control a `RootNavigator.tsx`:**
   - **Si NO iniciaste sesión:** solo muestra `WelcomeScreen` (Login) y `RegisterScreen` (Registro). Es imposible entrar a datos internos sin autenticarse.
   - **Si SÍ iniciaste sesión:** abre `MainTabs` (las 5 pestañas inferiores con barra animada `AnimatedTabBar.tsx`) + permite abrir por encima las pantallas auxiliares (`CreateRequest`, `RequestDetail`, `CreateOrder`, `OrderDetail`, `Calendar`, `BreedGuide`).

### Qué hace cada pantalla
- **`WelcomeScreen` y `RegisterScreen`:** inicio de sesión y registro en Firebase Auth, guardando perfil en `users` (SQLite y Firestore).
- **`HomeScreen`:** tablero principal con saludo personalizado, citas de hoy, cápsula de clima en tiempo real, contadores de **Clínica activa** y **Pedidos activos**, accesos rápidos (Guía de razas, Nueva atención, Nuevo pedido) y últimas actividades.
- **`RequestsScreen`:** cola clínica compartida con búsqueda, filtros animados (`LayoutAnimation`), skeletons de carga, tarjeta de 2 zonas con foto de raza y estado.
- **`CreateRequestScreen` y `RequestDetailScreen`:** registro/edición de pacientes con selector de razas, triaje de prioridad, cambio de estado y botones directos de WhatsApp y Llamar al tutor.
- **`OrdersScreen`:** lista de pedidos con filtros por estado/categoría, suma total de ventas activas y tarjetas con producto y boleta.
- **`CreateOrderScreen` y `OrderDetailScreen`:** venta de productos del catálogo, emisión de **Boleta de Venta (`B001-XXXX`)** con Yape/Plin, Efectivo o Tarjeta, desglose IGV 18% y envío por WhatsApp.
- **`CatalogScreen`:** vitrina de 24 productos veterinarios con búsqueda, filtro por categoría/especie y stock actualizado al instante según los pedidos.
- **`CalendarScreen`:** calendario mensual interactivo (Lunes a Domingo) que muestra qué días tienen citas o urgencias y el cronograma del día elegido.
- **`BreedGuideScreen`:** enciclopedia rápida de razas de perros y gatos con botón directo **Registrar atención con esta raza**.
- **`SettingsScreen`:** ficha del profesional activo, lista compartida de **Equipo clínico**, pacientes recientes con su foto, **Tarifario de servicios** (editable solo por el Director Médico), preferencias y cierre de sesión.

---

## 8. Guión sugerido para exponer (5 a 6 minutos)

1. **Introducción (45 seg):** *"Buenos días. Amipets es una app móvil para clínicas veterinarias con Pet Shop. Nació porque al usar WhatsApp y Excel se duplicaban pedidos, había errores de cálculo y la recepción se quedaba sin trabajar si fallaba el internet."*
2. **Arquitectura en 4 capas (1 min):** *"La diseñamos con Clean Architecture en 4 capas dentro de `src/`: `domain` con las entidades puras, `application` con la lógica de totales, boletas y clima, `infrastructure` con SQLite, Firebase y APIs REST, y `presentation` con nuestras 13 pantallas y contextos."*
3. **Base de datos y Backend híbrido (1 min):** *"Cada acción guarda primero en `amipets_store.db` en SQLite con 4 tablas (`users`, `orders`, `requests`, `user_settings`), por eso funciona en Modo Avión. Cuando hay red, los servicios de Firebase sincronizan automáticamente con Cloud Firestore en tiempo real y con reglas de seguridad por rol entre Director Médico y Recepción."*
4. **Demo en vivo de APIs REST (1 min 30 seg):**
   - Mostrar en **Inicio** la cápsula de **Clima** (`Open-Meteo`) cambiando de Lima a Chiclayo/Cusco.
   - Abrir **Guía de razas** (`Dog API v2`, `Dog CEO`, `TheCatAPI`) y pulsar **Registrar atención con esta raza** para ver cómo precarga especie, raza y fotografía en la tarjeta.
   - Abrir **Catálogo** (`DummyJSON` adaptado a productos veterinarios de Perú) y crear un pedido.
5. **Demo de Boleta, WhatsApp y Calendario (1 min):**
   - Emitir una **Boleta de Venta** (`B001-XXXX`), mostrar el IGV 18% y la opción de compartir por WhatsApp.
   - Mostrar el **Calendario Clínico** mensual y el **Equipo clínico** en Ajustes.
6. **Cierre (30 seg):** *"Todo corre de forma fluida a 60 FPS con animaciones nativas, compilado y probado en APK Android."*

---

## 9. Preguntas típicas del jurado y respuestas cortas

- **¿Por qué usan SQLite si ya tienen Firebase?**
  *Porque una veterinaria no puede detener su atención si se cae el WiFi o los datos. SQLite garantiza respuesta instantánea y operación 100% offline, mientras Firebase aporta respaldo en la nube y trabajo colaborativo entre el médico y recepción.*
- **¿Cómo evitan que se dupliquen los pedidos cuando vuelve el internet?**
  *Cada pedido y solicitud nace en la capa `application` con un ID único determinístico. Al subirlo a Firestore usamos ese mismo ID como nombre del documento (`setDoc` con merge), así nunca crea duplicados aunque se reintente varias veces.*
- **¿Cómo manejan la seguridad en Firebase?**
  *Con reglas en `firestore.rules`: nadie sin sesión iniciada puede leer o escribir; solo cada usuario toca sus propias preferencias; y acciones críticas como cambiar los precios del tarifario oficial o borrar registros ajenos están restringidas al rol `ADMIN` (Director Médico).*
- **¿El catálogo de DummyJSON se edita en la API externa?**
  *No, DummyJSON es una API pública de lectura (`GET`) que usamos para validar el flujo de red y adaptarla a nuestro catálogo veterinario. Nuestro CRUD completo (Crear, Leer, Editar y Eliminar) opera sobre Pedidos, Solicitudes Clínicas, Usuarios y Ajustes, y además descuenta automáticamente el stock visible en el catálogo.*
- **¿Qué pasa si una API externa (como razas o clima) se cae o no hay red?**
  *Todas las APIs tienen timeout con `AbortController`, caché local en `AsyncStorage` y respaldos automáticos (por ejemplo, si falla `TheCatAPI`, la app consulta automáticamente `CatFact Ninja`; si falla una foto de raza, `PetAvatar` muestra la foto por defecto de la especie).*
