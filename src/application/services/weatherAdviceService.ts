import { CityOption, PetWeatherAdvice, WeatherData } from '../../domain/models/weather';

export const PERU_CITIES: CityOption[] = [
  { id: 'lima', name: 'Lima', latitude: -12.0464, longitude: -77.0428 },
  { id: 'arequipa', name: 'Arequipa', latitude: -16.409, longitude: -71.5375 },
  { id: 'trujillo', name: 'Trujillo', latitude: -8.1116, longitude: -79.0287 },
  { id: 'cusco', name: 'Cusco', latitude: -13.5319, longitude: -71.9675 },
  { id: 'piura', name: 'Piura', latitude: -5.1945, longitude: -80.6328 },
  { id: 'chiclayo', name: 'Chiclayo', latitude: -6.7714, longitude: -79.8409 },
];

export interface WeatherConditionMeta {
  label: string;
  icon: string;
  isRainy: boolean;
  isStorm: boolean;
}

export function getWeatherConditionMeta(weatherCode: number, isDay: boolean): WeatherConditionMeta {
  if (weatherCode === 0) {
    return {
      label: 'Despejado',
      icon: isDay ? 'sunny-outline' : 'moon-outline',
      isRainy: false,
      isStorm: false,
    };
  }
  if (weatherCode >= 1 && weatherCode <= 3) {
    return {
      label: weatherCode === 3 ? 'Nublado' : 'Parcialmente nublado',
      icon: weatherCode === 3 ? 'cloudy-outline' : isDay ? 'partly-sunny-outline' : 'cloudy-night-outline',
      isRainy: false,
      isStorm: false,
    };
  }
  if (weatherCode === 45 || weatherCode === 48) {
    return {
      label: 'Neblina',
      icon: 'cloud-outline',
      isRainy: false,
      isStorm: false,
    };
  }
  if ((weatherCode >= 51 && weatherCode <= 67) || (weatherCode >= 80 && weatherCode <= 82)) {
    return {
      label: weatherCode <= 55 ? 'Llovizna' : 'Lluvia',
      icon: 'rainy-outline',
      isRainy: true,
      isStorm: false,
    };
  }
  if (weatherCode >= 71 && weatherCode <= 77) {
    return {
      label: 'Nieve o granizo',
      icon: 'snow-outline',
      isRainy: true,
      isStorm: false,
    };
  }
  if (weatherCode >= 95 && weatherCode <= 99) {
    return {
      label: 'Tormenta eléctrica',
      icon: 'thunderstorm-outline',
      isRainy: true,
      isStorm: true,
    };
  }
  return {
    label: 'Variable',
    icon: isDay ? 'partly-sunny-outline' : 'cloudy-night-outline',
    isRainy: false,
    isStorm: false,
  };
}

export function getPetWeatherAdvice(weather: WeatherData): PetWeatherAdvice {
  const meta = getWeatherConditionMeta(weather.weatherCode, weather.isDay);
  const { temperatureC, uvIndexMax, isDay, humidityPercent } = weather;

  if (meta.isStorm || temperatureC >= 30 || (isDay && uvIndexMax >= 9 && temperatureC >= 26)) {
    return {
      level: 'ALERTA',
      conditionLabel: meta.label,
      icon: meta.icon,
      badgeLabel: 'Precaución alta',
      walkAdvice: meta.isStorm
        ? 'Evita salidas al aire libre durante la tormenta y mantén a tu mascota en un ambiente interior tranquilo y seguro.'
        : 'Evita paseos entre 10:00 y 16:00 por el calor del suelo y la radiación UV. Prioriza sombra, hidratación y descansos frecuentes.',
      groomingAdvice: meta.isStorm
        ? 'Si tiene cita de baño o peluquería, trasládala protegida de la lluvia y asegúrate de que salga bien seca.'
        : 'Recomendable un baño refrescante con agua templada y cepillado suave; evita cortes demasiado cortos para no exponer la piel al sol.',
    };
  }

  if (meta.isRainy || temperatureC >= 26 || temperatureC <= 13 || (isDay && uvIndexMax >= 7)) {
    const walkAdvice = meta.isRainy
      ? 'Si salen con lluvia, protege a tu mascota de la humedad y seca bien patas, orejas y pelaje al volver para prevenir resfriados o irritaciones.'
      : temperatureC <= 13
        ? 'Prefiere paseos cortos en horas con menos frío, abriga a mascotas sensibles y evita corrientes de aire al regresar.'
        : 'Elige horarios frescos por la mañana o al atardecer, ofrece agua con frecuencia y evita superficies muy calientes.';

    const groomingAdvice =
      meta.isRainy || temperatureC <= 13 || humidityPercent >= 80
        ? 'Asegura un secado completo con aire tibio después del baño y evita sacar a tu mascota húmeda al exterior.'
        : 'Buen momento para un baño hidratante, cepillado general y revisión de almohadillas.';

    return {
      level: 'PRECAUCION',
      conditionLabel: meta.label,
      icon: meta.icon,
      badgeLabel: 'Cuidado moderado',
      walkAdvice,
      groomingAdvice,
    };
  }

  return {
    level: 'OPTIMO',
    conditionLabel: meta.label,
    icon: meta.icon,
    badgeLabel: 'Ideal para paseo',
    walkAdvice:
      'Clima agradable para paseos y actividad al aire libre con cualquier mascota, manteniendo su hidratación habitual.',
    groomingAdvice:
      'Condiciones ideales para baño, cepillado, peluquería y corte de uñas con total comodidad al salir.',
  };
}
