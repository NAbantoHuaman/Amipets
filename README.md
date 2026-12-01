# Amipets — Clínica Veterinaria y Pet Shop

## Descarga del APK Compilado (Android)

- **Descargar instalador (`Amipets.apk`):** [Descargar APK desde Google Drive](https://drive.google.com/file/d/12A_XywMWdJG8zr70Li4ZlMlp_mhaRU4V/view?usp=sharing)
- **Instalación directa:** Descarga el archivo en tu dispositivo Android, habilita *"Instalar aplicaciones desconocidas"* si el sistema lo solicita e instala el paquete `com.amipets.app` (Android 7.0+ / `minSdk 24`).
- **Incluye:** Ícono y pantalla de carga personalizados, persistencia offline unificada en 4 tablas SQLite, sincronización compartida en tiempo real con Firebase Firestore, boletas de venta digitales con WhatsApp, catálogo Pet Shop, clima para paseos y guía clínica de razas caninas y felinas con fotografías reales.

---

## Descripción del Proyecto

**Amipets** es una aplicación móvil desarrollada en **React Native** con **Expo (SDK 58)**, **TypeScript**, **SQLite (`expo-sqlite`)**, **Firebase** y **APIs REST externas** bajo **Clean Architecture** en 4 capas. Está orientada a emprendimientos veterinarios y tiendas de mascotas que necesitan gestionar solicitudes clínicas y controlar pedidos de tienda con funcionamiento completo sin conexión a internet y sincronización automática en tiempo real.

### Contexto y Problemática
Amipets opera simultáneamente como clínica veterinaria y tienda de mascotas (alimentos, accesorios, ropa y juguetes para perros y gatos). Anteriormente, los pedidos y atenciones se anotaban de forma manual por WhatsApp y hojas de cálculo, ocasionando duplicidad de registros, errores de cálculo, desorden en el historial por operador y bloqueos cuando no había cobertura móvil.

Con la aplicación móvil, todo el equipo autenticado de la clínica trabaja sobre una operación compartida y unificada:
- Los **usuarios, pedidos, solicitudes clínicas y ajustes** se almacenan primero en **SQLite (`amipets_store.db`, 4 tablas)**, sobreviven al cierre o reinicio del teléfono sin internet y se sincronizan automáticamente con **Cloud Firestore** sin generar duplicados apenas regresa la conexión.
- El equipo clínico (Director Médico y personal de recepción) comparte en tiempo real la cola clínica, los pedidos, el tarifario oficial y la trazabilidad de quién atendió cada registro, además de emitir **boletas de venta digitales (`B001-XXXX`)** listas para compartir por WhatsApp.
- El catálogo, el clima para paseos y la guía de razas consumen **servicios REST externos reales** con manejo explícito de carga (skeletons *shimmer*), error, reintento y respaldo local.

---

## Integrantes del Equipo

- **Institución:** Escuela de Tecnología — IDAT
- **Proyecto:** Aplicativo Móvil para Clínica Veterinaria y Pet Shop (**Amipets**)
- **Equipo de Desarrollo:**
  1. **Nestor Jose Abanto Huaman** — Arquitectura Limpia en 4 Capas, Modelado de Dominio, SQLite, Firebase, Sincronización Offline/Online e Integraciones REST (`src/domain/`, `src/application/`, `src/infrastructure/`)
  2. **Elmo Torres Ordoñez** — Diseño UI/UX, Sistema de Diseño, Tokens y Componentes Reutilizables (`src/presentation/components/`, `src/presentation/theme/`)
  3. **Joel Yaro Leguia** — Pantallas Asistenciales y Tienda, Navegación, Flujo CRUD y Consumo REST en UI (`src/presentation/screens/`, `src/presentation/navigation/`, `src/presentation/utils/`)

---

## Requisitos del Entorno

- **Sistema Operativo:** Windows 10/11, macOS o Linux
- **Node.js:** Versión 20.x o superior
- **Gestor de paquetes:** `npm` (incluido con Node.js)
- **Control de versiones:** Git
- **Ejecución móvil:**
  - Android Studio con emulador Android, o dispositivo físico Android con **Expo Go** / `.apk` compilado
- **Cuentas en la nube (opcional para despliegue propio o build remoto):**
  - Cuenta en **Firebase** (proyecto vinculado: `amipets-d469c`)
  - Cuenta en **Expo (EAS)** para compilación remota de `.apk` / `.aab`

---

## Configuración del Entorno y Credenciales de Firebase (Variables de Entorno)

La aplicación utiliza **Firebase Authentication** y **Cloud Firestore** mediante variables públicas de Expo (`EXPO_PUBLIC_*`).

> **Inicio inmediato sin configuración adicional:** `src/infrastructure/services/firebaseConfig.ts` ya incluye como respaldo automático la configuración pública del proyecto `amipets-d469c` (la misma declarada en `eas.json` y protegida por `firestore.rules`). Por ello, al clonar el repositorio basta ejecutar `npm install` y `npx expo start` para que el aplicativo levante directamente sin requerir un archivo `.env` manual.

### 1. (Opcional) Sobrescribir con un archivo `.env` propio
En la raíz del proyecto, copia `.env.example` hacia `.env`:

```powershell
Copy-Item .env.example .env
```

Completa las 6 variables con los valores de tu Web App registrada en **Firebase Console -> Configuración del proyecto -> Tus apps**:

```env
EXPO_PUBLIC_FIREBASE_API_KEY=tu_api_key_de_firebase
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=tu_proyecto.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=tu_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=tu_proyecto.firebasestorage.app
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=tu_messaging_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=tu_app_id
```

| Variable | Propósito |
|---|---|
| `EXPO_PUBLIC_FIREBASE_API_KEY` | Clave pública de la Web App en Firebase |
| `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` | Dominio de autenticación de Firebase |
| `EXPO_PUBLIC_FIREBASE_PROJECT_ID` | Identificador del proyecto Firebase (`amipets-d469c`) |
| `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` | Bucket asociado al proyecto Firebase |
| `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Identificador del remitente de Firebase |
| `EXPO_PUBLIC_FIREBASE_APP_ID` | Identificador de la aplicación registrada en Firebase |

### 2. Credenciales para compilación remota en Expo (EAS)
Expo EAS Build no sube archivos ignorados por Git (`.env`), por lo que los perfiles `development`, `preview` y `production` en `eas.json` ya declaran el bloque `"env"` con las variables `EXPO_PUBLIC_FIREBASE_*` necesarias para compilar en la nube (alternativamente pueden gestionarse como EAS Environment Variables desde `expo.dev`).

### 3. Reglas y servicios de Firebase
El repositorio incluye la configuración lista en `firebase.json`, `.firebaserc`, `firestore.rules`, `firestore.indexes.json` y `storage.rules`:
- **Firebase Authentication:** proveedor `Email/Password` habilitado (`auth.providers.emailPassword: true`).
- **Cloud Firestore:** operación compartida para personal clínico autenticado:
  - `orders`, `requests` y `users`: lectura/creación/actualización para el equipo autenticado de la clínica (trazabilidad por operador y control de borrado masivo reservado al rol `ADMIN`).
  - `clinic_settings/main`: tarifario oficial compartido con modificación exclusiva para el Director Médico (`ADMIN`).
  - `user_settings/{uid}`: preferencias personales de notificación y lecturas por usuario.
- Si deseas desplegar o actualizar reglas con Firebase CLI:

```powershell
npx.cmd -y firebase-tools@latest login
npx.cmd -y firebase-tools@latest deploy --only firestore:rules,auth --project amipets-d469c
```

### 4. APIs externas sin API key obligatoria
Las 5 APIs externas integradas para catálogo (`dummyjson.com`), clima (`api.open-meteo.com`) y guía/selector de razas (`dogapi.dog`, `dog.ceo`, `api.thecatapi.com` con `DEMO-API-KEY` y respaldo en `catfact.ninja`) son públicas y no requieren configurar credenciales privadas en `.env`.

---

## Pasos de Instalación

1. **Clonar el repositorio:**
   ```powershell
   git clone https://github.com/NAbantoHuaman/Amipets.git
   cd Amipets
   ```

2. **Instalar las dependencias del proyecto:**
   ```powershell
   npm install
   ```

3. *(Opcional)* **Variables de entorno personalizadas:**
   El proyecto levanta de forma directa tras `npm install` gracias a los valores por defecto en `firebaseConfig.ts`. Solo necesitas crear `.env` desde `.env.example` si deseas apuntar a otro proyecto de Firebase.

4. **Verificar compilación TypeScript:**
   ```powershell
   node ./node_modules/typescript/bin/tsc --noEmit
   ```

---

## Pasos de Ejecución

1. **Iniciar el servidor de desarrollo de Expo:**
   ```powershell
   npx expo start
   ```
   Opciones dentro de la consola interactiva:
   - Presiona `a` para abrir la app en **emulador Android**.
   - Presiona `w` para abrir la versión **Web** en el navegador.
   - Escanea el código **QR** con **Expo Go** desde un teléfono Android conectado a la misma red.

2. **Verificar el bundle de producción Android localmente (sin compilar en la nube):**
   ```powershell
   npx.cmd expo export --platform android --output-dir .expo-verify-dist
   ```
   Esta comprobación empaqueta el código JavaScript/Hermes y los 90 assets locales usando `metro.config.js`. Tras verificar, puedes eliminar la carpeta `.expo-verify-dist`.

---

## Pasos para Generar el APK

El proyecto ya cuenta con:
- **`app.json`:** paquete Android `com.amipets.app`, ícono ilustrado personalizado adaptativo (`#27705F`), pantalla de carga (`#FAF6EF`), orientación `portrait`, modo claro (`userInterfaceStyle: "light"`) y plugins nativos (`expo-sqlite`, `expo-font`, `expo-image-picker` con `microphonePermission: false`).
- **`eas.json`:** perfil `preview` configurado con `"buildType": "apk"` (instalación directa) y perfil `production` con `"buildType": "app-bundle"` (`.aab` para Google Play).
- **`metro.config.js`:** soporte `.cjs` compatible con `firebase@^13.4.0` en builds nativos Android.

### Opción A: Compilación local con Android Gradle (sin límites de nube)
Con Android SDK y JDK 21 configurados (`android/local.properties`):

```bash
cd android
./gradlew assembleRelease --no-daemon
```

El instalador se genera en `android/app/build/outputs/apk/release/app-release.apk`.

Para compilar e instalar directamente sobre un emulador Android `x86_64` abierto en Android Studio:

```bash
cd android
./gradlew installRelease --no-daemon -PreactNativeArchitectures=x86_64
```

### Opción B: Compilación en la nube con Expo EAS

1. **Iniciar sesión en tu cuenta de Expo:**
   ```powershell
   npx.cmd -y eas-cli login
   ```

2. **Vincular el proyecto con Expo EAS (solo la primera vez):**
   ```powershell
   npx.cmd -y eas-cli init
   ```

3. **Generar el archivo `.apk` instalable en Android:**
   ```powershell
   npx.cmd -y eas-cli build -p android --profile preview
   ```
   Al finalizar el proceso en la nube de EAS, la terminal mostrará la URL de descarga directa y un código QR para instalar el `.apk` en cualquier dispositivo Android.

4. *(Opcional)* **Generar `.aab` para publicación en Play Store:**
   ```powershell
   npx.cmd -y eas-cli build -p android --profile production
   ```

---

## Funcionalidades Implementadas

### 1. Autenticación, Roles y Equipo Clínico (Firebase Authentication + Firestore)
- Inicio de sesión (`WelcomeScreen`) y registro de cuentas (`RegisterScreen`) con correo electrónico, contraseña, nombre completo y horario de atención.
- Roles diferenciados: **Director Médico (`ADMIN`)** con permisos exclusivos para editar el tarifario oficial y vaciar registros globales, y **Recepción & Ventas (`RECEPTION`)** compartiendo la operación clínica diaria.
- Directorio de **Equipo clínico** en **Ajustes** y trazabilidad visible (`Atendido por`) en tarjetas y detalles de solicitudes y pedidos.
- Persistencia de sesión nativa mediante `AsyncStorage` (`getReactNativePersistence`) y guard de navegación en `RootNavigator.tsx`.

### 2. Persistencia Local SQLite Unificada (`expo-sqlite`)
- Base de datos relacional local `amipets_store.db` con **4 tablas** (`users`, `orders`, `requests`, `user_settings`) administradas desde `src/infrastructure/database/sqlite.ts` y los repositorios en `src/infrastructure/repositories/` (con respaldo automático en `localStorage` para Web).
- CRUD completo de solicitudes clínicas y pedidos de tienda con recuperación inmediata tras reiniciar la app incluso sin conexión, cálculo automático de subtotales/totales y control dinámico de stock.

### 3. Sincronización Automática Offline/Online en Tiempo Real
- Detección automática de conectividad con `@react-native-community/netinfo` en `OrdersContext.tsx` y `RequestsProvider.tsx`.
- Escucha en tiempo real mediante `onSnapshot` (`firebaseOrderSyncService.ts` y `firebaseRequestSyncService.ts`) para solicitudes, pedidos, tarifario compartido y preferencias.
- Envío automático en segundo plano de cambios pendientes y borrados lógicos (`deletedAt`) hacia **Cloud Firestore** apenas regresa el internet, previniendo duplicados con IDs determinísticos y colas de resincronización.

### 4. Boleta de Venta Digital y Compartir por WhatsApp
- Generación instantánea de **Boleta de Venta (`B001-XXXX`)** desde `CreateOrderScreen.tsx` y `OrderDetailScreen.tsx` mediante `receiptService.ts` y `PaymentReceiptCard.tsx`.
- Selección de método de pago (`Yape / Plin`, `Efectivo` o `Tarjeta`), desglose tributario automático (**Subtotal**, **IGV 18%** y **Total**), cajero responsable y código único sincronizado en SQLite y Firestore.
- Vista previa modal de la boleta con opción directa para **compartir detalle por WhatsApp** junto al cliente.

### 5. Consumo de Servicios REST y APIs Externas
- **Catálogo Pet Shop (`GET https://dummyjson.com/products?limit=24`):** Carga 24 productos reales de mascota con fotografía local, SKU, especie objetivo (`Perro` / `Gato`), búsqueda, filtros por categoría, stock dinámico y modal de detalle rápido.
- **Clima para paseos y baño (`GET https://api.open-meteo.com/v1/forecast`):** Consulta temperatura actual, sensación térmica, humedad, viento e índice UV para 6 ciudades de Perú (`Lima`, `Arequipa`, `Trujillo`, `Cusco`, `Piura`, `Chiclayo`) generando recomendaciones clínicas para paseos y grooming desde `weatherAdviceService.ts`, con cápsula fija superior en el banner de Inicio.
- **Guía clínica y selector de razas (`Dog API v2`, `Dog CEO`, `TheCatAPI` y `CatFact Ninja`):**
  - Pantalla `BreedGuideScreen` accesible desde Inicio con pestañas **Perros** (`dogapi.dog`, paginación incremental, peso, esperanza de vida, energía, grooming e indicador hipoalergénico) y **Gatos** (`api.thecatapi.com` con `107` razas felinas, `66` con fotografía real propia, peso, altura promedio, esperanza de vida, pelaje en español y chips de temperamento, manteniendo `catfact.ninja` como respaldo automático).
  - Búsqueda en vivo, acceso directo para crear una atención clínica con la raza seleccionada y selector modal `BreedPickerModal` en `CreateRequestScreen` apoyado en `dog.ceo` y `TheCatAPI`.

### 6. Módulo Clínico, Sistema de Diseño y Animaciones Nativas
- Admisión de pacientes con triaje (`URGENTE`, `ALTA`, `MEDIA`, `BAJA`), especie, raza opcional, agenda semanal (`CalendarScreen`) y tarifario configurable.
- Paleta **Verde Salvia Clínico + Crema Cálido** (`#1F6F5C` primario, `#B8652A` acento de tienda, `#FAF6EF` fondo con patrón de patitas `PawBackdrop`, retratos por especie en `PetAvatar` e ilustraciones transparentes integradas en `EmptyState`) con tipografías `Poppins` y `Caveat`.
- Animaciones nativas a 60 FPS (`useNativeDriver: true`): barra inferior `AnimatedTabBar` con cápsula deslizante y rebote *spring*, skeletons animados con brillo *shimmer* (`Skeleton.tsx`), transiciones suaves de listas al filtrar/buscar (`LayoutAnimation` en `layoutAnimation.ts`) y micro-interacciones (`PressableScale`, `FadeInView`, `PulseView`).

### Stack Tecnológico
- **Framework:** React Native `0.88.1` + Expo `~58.0.26`
- **Lenguaje:** TypeScript (`strict: true`)
- **Nube:** `firebase@^13.4.0` (Authentication, Cloud Firestore)
- **Persistencia local:** `expo-sqlite` + `@react-native-async-storage/async-storage`
- **Red y multimedia:** `@react-native-community/netinfo`, `expo-image-picker`, `expo-system-ui`
- **Navegación e íconos:** `@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`, `@expo/vector-icons`

---

## Cómo Probar el CRUD con SQLite y Sincronización Compartida

1. **Iniciar sesión:** Crea una cuenta en **Crear cuenta** o inicia sesión con una cuenta registrada de la clínica.
2. **Probar CREATE sin conexión (Modo Avión):**
   - Activa el **Modo Avión** (o desconecta WiFi/datos).
   - Ve a la pestaña **Pedidos**: verás el indicador de **Sin conexión · Guardado local**.
   - Toca **+ Nuevo**, selecciona un producto del catálogo (disponible offline gracias al respaldo incluido), ajusta cantidad, ingresa datos del cliente, elige el método de pago y toca **Generar comprobante y adjuntar** (o guarda sin boleta) y luego **Guardar pedido**.
3. **Probar READ y persistencia al reiniciar:**
   - Verifica el pedido creado en la lista de **Pedidos** con su estado pendiente de envío a la nube.
   - Cierra por completo la aplicación (swipe out desde recientes) y vuelve a abrirla aún en Modo Avión: el pedido, las solicitudes y el perfil siguen cargando desde **SQLite (`amipets_store.db`)**.
4. **Probar UPDATE:**
   - Abre el pedido en **Detalle del pedido** (`OrderDetailScreen`).
   - Cambia su estado (`En proceso` o `Entregado`), genera o abre su **Boleta de Venta** o toca **Editar** para modificar cliente, producto o cantidad y guardar.
5. **Probar sincronización automática y prevención de duplicados:**
   - Desactiva el Modo Avión y espera unos segundos (la sincronización ocurre sola sin pasos extra gracias al detector `NetInfo`).
   - El pedido y sus cambios suben a Firestore usando su `id` único sin duplicarse, y cualquier otra sesión iniciada en la clínica lo verá reflejado en tiempo real.
6. **Probar DELETE:**
   - En **Detalle del pedido**, toca **Eliminar pedido** y confirma. El registro se retira de SQLite y el borrado lógico se propaga a Firestore para evitar que reaparezca.

---

## Cómo Probar el Consumo REST

### 1. Catálogo Pet Shop (`dummyjson.com`)
1. Con internet activo, entra a la pestaña **Catálogo**: observa el skeleton inicial y luego la lista de 24 productos reales.
2. Usa la barra de búsqueda, filtra por categoría (`Alimento`, `Accesorios`, `Ropa`, `Juguetes`) o especie (`Perro` / `Gato`) con transición animada, y toca un producto para abrir el modal de detalle rápido.
3. Activa el **Modo Avión** y recarga el catálogo desde cero para comprobar el estado de error de red y el botón **Reintentar** al recuperar conexión.

### 2. Clima para Paseos y Baño (`api.open-meteo.com`)
1. En la pantalla **Inicio**, toca la píldora de clima fija en la fila superior del banner principal para abrir el panel **Clima para paseos**.
2. Cambia entre ciudades (`Lima`, `Arequipa`, `Trujillo`, `Cusco`, `Piura`, `Chiclayo`) para ver el skeleton de carga y la actualización de temperatura, sensación térmica, humedad, viento, índice UV máximo y recomendaciones automáticas de **Paseo** y **Baño y grooming**.
3. Si pierdes internet después de consultar una ciudad, verás los últimos datos guardados con el aviso discreto de respaldo offline (o el botón **Reintentar** si nunca se consultó antes).

### 3. Guía Clínica y Selector de Razas (`dogapi.dog`, `dog.ceo`, `api.thecatapi.com`, `catfact.ninja`)
1. En **Inicio**, toca **Guía clínica de razas**.
2. Explora la pestaña **Perros** (fotografías reales, peso, esperanza de vida, pelaje, indicador hipoalergénico y botón **Cargar más razas** para paginación) y cambia a **Gatos** para revisar las fichas con fotografías propias, altura, peso, esperanza de vida y temperamento provenientes de **TheCatAPI** (con respaldo automático de **CatFact Ninja**).
3. Usa el buscador (por nombre, origen, pelaje o temperamento), abre la ficha de una raza y presiona **Registrar atención con esta raza**: se abrirá **Nueva solicitud** con la especie y raza precargadas.
4. También puedes abrir **Nueva solicitud** manualmente, elegir especie **Perro** o **Gato** y tocar **Explorar razas** para abrir `BreedPickerModal` con búsqueda en vivo y selección inmediata.

---

## Estructura del Proyecto

El código fuente dentro de `src/` sigue **Clean Architecture** en 4 capas independientes (`domain` <- `application` <- `infrastructure` <- `presentation`):

```text
Amipets/
├── assets/
│   ├── images/                        # Portada, bienvenida e ilustraciones vacías transparentes (PNG)
│   ├── pets/                          # Retratos de mascotas por especie
│   └── products/                      # 24 fotografías reales del catálogo Pet Shop
├── docs/                              # Documentación del proyecto en PDF
├── src/
│   ├── domain/                        # [1] Entidades y contratos de repositorios
│   │   ├── models/                    # breed.ts, order.ts, product.ts, request.ts, user.ts, weather.ts
│   │   └── repositories/              # IOrderRepository.ts, IRequestRepository.ts
│   ├── application/                   # [2] Casos de uso, lógica de negocio y utilidades
│   │   ├── services/                  # authService.ts, orderService.ts, receiptService.ts, requestService.ts, weatherAdviceService.ts
│   │   └── utils/                     # id.ts
│   ├── infrastructure/                # [3] SQLite, consumo REST y Firebase
│   │   ├── database/                  # sqlite.ts (4 tablas: users, orders, requests, user_settings)
│   │   ├── repositories/              # SqliteOrderRepository.ts, SqliteRequestRepository.ts, SqliteSettingsRepository.ts, SqliteUserRepository.ts
│   │   └── services/                  # breedsApiService.ts, catalogApiService.ts, firebaseConfig.ts, firebaseOrderSyncService.ts, firebaseRequestSyncService.ts, weatherApiService.ts
│   └── presentation/                  # [4] UI, pantallas, navegación y estado
│       ├── components/                # BreedPickerModal.tsx, CatalogPickerModal.tsx, EmptyState.tsx, FadeInView.tsx, OrderCard.tsx, PawBackdrop.tsx, PaymentReceiptCard.tsx, PetAvatar.tsx, PressableScale.tsx, PulseView.tsx, RequestCard.tsx, Skeleton.tsx, WeatherPetCard.tsx, Chips.tsx, etc.
│       ├── context/                   # AuthContext.tsx, CatalogContext.tsx, OrdersContext.tsx, RequestsContext.ts, RequestsProvider.tsx, ToastContext.tsx
│       ├── navigation/                # AnimatedTabBar.tsx, MainTabs.tsx, RootNavigator.tsx, types.ts
│       ├── screens/                   # WelcomeScreen, RegisterScreen, HomeScreen, BreedGuideScreen, OrdersScreen, CreateOrderScreen, OrderDetailScreen, CatalogScreen, RequestsScreen, CreateRequestScreen, RequestDetailScreen, CalendarScreen, SettingsScreen
│       ├── store/                     # actions.ts, initialState.ts, requestsReducer.ts
│       ├── theme/                     # colors.ts, typography.ts, index.ts
│       └── utils/                     # date.ts, layoutAnimation.ts, orderMeta.ts, requestMeta.ts, requests.ts, validation.ts
├── App.tsx                            # Punto de entrada raíz y proveedores
├── app.json                           # Configuración de Expo, paquete Android y plugins nativos
├── eas.json                           # Perfiles de compilación EAS (preview APK / production AAB)
├── metro.config.js                    # Configuración Metro compatible con Firebase JS SDK
├── firebase.json                      # Configuración CLI de Auth, Firestore y Storage
├── firestore.rules                    # Reglas compartidas de clínica y control ADMIN en Firestore
├── firestore.indexes.json             # Índices compuestos de Firestore
├── storage.rules                      # Reglas de Storage incluidas en el proyecto
├── .env.example                       # Plantilla de variables de entorno de Firebase
├── tsconfig.json                      # Configuración TypeScript (strict)
└── package.json                       # Dependencias y scripts
```

---

## Licencia

Proyecto académico desarrollado para fines educativos y de demostración técnica en la Escuela de Tecnología — IDAT.
