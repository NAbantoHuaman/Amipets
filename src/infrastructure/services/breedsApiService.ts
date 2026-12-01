import AsyncStorage from '@react-native-async-storage/async-storage';
import { DogBreedsPageResult, PetBreed } from '../../domain/models/breed';
import { Species } from '../../domain/models/request';

const DOG_BREEDS_CACHE_KEY = 'amipets_dog_breeds_page1_v1';
const DOG_NAMES_CACHE_KEY = 'amipets_dog_breed_names_v1';
const DOG_PATHS_CACHE_KEY = 'amipets_dog_breed_paths_v1';
const CAT_BREEDS_CACHE_KEY = 'amipets_cat_breeds_v2';
const BREED_PHOTOS_CACHE_KEY = 'amipets_breed_photo_map_v1';
const REQUEST_TIMEOUT_MS = 12_000;
const PHOTO_LOOKUP_TIMEOUT_MS = 8_000;

const breedPhotoMemory = new Map<string, string | null>();
let dogBreedPathMap: Record<string, string> | null = null;
let photoMapHydrated = false;
const inFlightPhotoLookups = new Map<string, Promise<string | null>>();

function normalizeBreedKey(species: Species, breedName: string): string {
  return `${species}:${breedName.trim().toLowerCase()}`;
}

function isGenericMixedBreed(breedName: string): boolean {
  const norm = breedName.trim().toLowerCase();
  if (!norm) return true;
  return (
    norm.includes('mestizo') ||
    norm.includes('criollo') ||
    norm.includes('domestico') ||
    norm.includes('doméstico') ||
    norm.includes('comun') ||
    norm.includes('común')
  );
}

async function hydrateBreedPhotoMap(): Promise<void> {
  if (photoMapHydrated) return;
  photoMapHydrated = true;
  try {
    const raw = await AsyncStorage.getItem(BREED_PHOTOS_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, string>;
    if (!parsed || typeof parsed !== 'object') return;
    Object.entries(parsed).forEach(([k, v]) => {
      if (typeof v === 'string' && v && !breedPhotoMemory.has(k)) {
        breedPhotoMemory.set(k, v);
      }
    });
  } catch {}
}

async function persistBreedPhotoMap(): Promise<void> {
  try {
    const obj: Record<string, string> = {};
    breedPhotoMemory.forEach((v, k) => {
      if (typeof v === 'string' && v) obj[k] = v;
    });
    await AsyncStorage.setItem(BREED_PHOTOS_CACHE_KEY, JSON.stringify(obj));
  } catch {}
}

export function rememberBreedImageUrl(
  species: Species | undefined,
  breedName: string | undefined,
  imageUrl?: string,
): void {
  if ((species !== 'PERRO' && species !== 'GATO') || !breedName || !imageUrl) return;
  if (isGenericMixedBreed(breedName)) return;
  const key = normalizeBreedKey(species, breedName);
  breedPhotoMemory.set(key, imageUrl);
  void persistBreedPhotoMap();
}

export function getCachedBreedImageUrlSync(
  species?: Species,
  breedName?: string,
): string | null {
  if ((species !== 'PERRO' && species !== 'GATO') || !breedName) return null;
  if (isGenericMixedBreed(breedName)) return null;
  const key = normalizeBreedKey(species, breedName);
  return breedPhotoMemory.get(key) ?? null;
}

interface DogApiV2Image {
  url?: string;
  thumb?: string;
  medium?: string;
}

interface DogApiV2Item {
  id: string;
  attributes?: {
    name?: string;
    description?: string;
    life?: { min?: number; max?: number };
    male_weight?: { min?: number; max?: number };
    female_weight?: { min?: number; max?: number };
    hypoallergenic?: boolean;
    origin?: { country?: string; region?: string };
    coat?: { type?: string; length?: string };
    traits?: {
      energy?: number;
      grooming?: number;
      exercise_minutes?: number;
    };
    images?: DogApiV2Image[];
  };
}

interface DogApiV2Response {
  data?: DogApiV2Item[];
  meta?: {
    pagination?: {
      current?: number;
      next?: number | null;
    };
  };
}

interface DogCeoListResponse {
  message?: Record<string, string[]>;
}

interface CatFactBreedItem {
  breed?: string;
  country?: string;
  origin?: string;
  coat?: string;
  pattern?: string;
}

interface CatFactBreedsResponse {
  data?: CatFactBreedItem[];
}

interface TheCatApiBreedItem {
  id: string;
  name?: string;
  origin?: string;
  life_span?: string;
  temperament?: string;
  description?: string;
  breed_group?: string;
  reference_image_id?: string;
  hypoallergenic?: number;
  weight?: { metric?: string };
  height?: { metric?: string };
  image?: { url?: string };
}

function translateCoatType(type?: string, length?: string): string | undefined {
  const typeMap: Record<string, string> = {
    smooth: 'liso',
    wire: 'duro',
    curly: 'rizado',
    double: 'doble capa',
    wavy: 'ondulado',
    corded: 'acordonado',
    hairless: 'sin pelo',
    silky: 'sedoso',
  };
  const lengthMap: Record<string, string> = {
    short: 'corto',
    medium: 'medio',
    long: 'largo',
  };
  const parts: string[] = [];
  const normLength = length?.trim().toLowerCase();
  const normType = type?.trim().toLowerCase();

  if (normLength) parts.push(lengthMap[normLength] ?? normLength);
  if (normType) {
    if (normType in lengthMap) {
      if (!normLength) parts.push(lengthMap[normType]);
    } else {
      parts.push(typeMap[normType] ?? normType);
    }
  }
  if (parts.length === 0) return undefined;
  const joined = parts.join(' · ');
  return joined.charAt(0).toUpperCase() + joined.slice(1);
}

function translateCatCoatGroup(group?: string): string | undefined {
  if (!group?.trim()) return undefined;
  const map: Record<string, string> = {
    'short-haired': 'Pelo corto',
    'long-haired': 'Pelo largo',
    'semi-longhair': 'Pelo semilargo',
    'medium-hair': 'Pelo medio',
    'short/medium-hair': 'Corto / medio',
    'short/long-hair': 'Corto / largo',
    'short/semi-long': 'Corto / semilargo',
    'short/semi-longhair': 'Corto / semilargo',
    hairless: 'Sin pelo',
    'partially hairless': 'Parcialmente sin pelo',
    'hairless/short-legged': 'Sin pelo · patas cortas',
    rex: 'Rizado (Rex)',
    hybrid: 'Híbrido',
    varies: 'Variado',
  };
  const key = group.trim().toLowerCase();
  return map[key] ?? group.trim();
}

function normalizeRange(raw: string | undefined, unit: string): string | undefined {
  const cleaned = raw?.trim().replace(/\s*-\s*/g, '-');
  if (!cleaned) return undefined;
  return `${cleaned} ${unit}`;
}

function formatWeightRange(
  female?: { min?: number; max?: number },
  male?: { min?: number; max?: number },
): string | undefined {
  const mins = [female?.min, male?.min].filter((n): n is number => typeof n === 'number');
  const maxs = [female?.max, male?.max].filter((n): n is number => typeof n === 'number');
  if (mins.length === 0 || maxs.length === 0) return undefined;
  const minW = Math.min(...mins);
  const maxW = Math.max(...maxs);
  return minW === maxW ? `${minW} kg` : `${minW}-${maxW} kg`;
}

function capitalizeWords(text: string): string {
  return text
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export async function getCachedDogBreeds(): Promise<PetBreed[]> {
  try {
    const raw = await AsyncStorage.getItem(DOG_BREEDS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PetBreed[]) : [];
  } catch {
    return [];
  }
}

export async function getCachedDogBreedNames(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(DOG_NAMES_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

export async function getCachedCatBreeds(): Promise<PetBreed[]> {
  try {
    const raw = await AsyncStorage.getItem(CAT_BREEDS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PetBreed[]) : [];
  } catch {
    return [];
  }
}

export async function fetchDogBreedsPage(page = 1, pageSize = 30): Promise<DogBreedsPageResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(
      `https://dogapi.dog/api/v2/breeds?page[number]=${page}&page[size]=${pageSize}`,
      { signal: controller.signal },
    );
    if (!response.ok) {
      throw new Error(`No se pudo cargar la guía de razas caninas (código ${response.status}).`);
    }

    const payload = (await response.json()) as DogApiV2Response;
    const rawItems = Array.isArray(payload.data) ? payload.data : [];

    const items: PetBreed[] = rawItems.map((item) => {
      const attr = item.attributes ?? {};
      const lifeMin = attr.life?.min;
      const lifeMax = attr.life?.max;
      const lifeSpan =
        typeof lifeMin === 'number' && typeof lifeMax === 'number'
          ? `${lifeMin}-${lifeMax} años`
          : undefined;
      const firstImage = attr.images?.[0];

      return {
        id: `dog-${item.id}`,
        species: 'PERRO',
        name: attr.name?.trim() || 'Raza sin nombre',
        origin: attr.origin?.country || attr.origin?.region || undefined,
        coat: translateCoatType(attr.coat?.type, attr.coat?.length),
        lifeSpan,
        weightRange: formatWeightRange(attr.female_weight, attr.male_weight),
        hypoallergenic: Boolean(attr.hypoallergenic),
        energyLevel: attr.traits?.energy,
        groomingLevel: attr.traits?.grooming,
        exerciseMinutes: attr.traits?.exercise_minutes,
        description:
          attr.description?.trim() ||
          'Raza canina registrada en guía clínica. Evalúa peso, pelaje y actividad física en consulta.',
        imageUrl: firstImage?.medium ?? firstImage?.thumb ?? firstImage?.url,
      };
    });

    if (page === 1 && items.length > 0) {
      await AsyncStorage.setItem(DOG_BREEDS_CACHE_KEY, JSON.stringify(items)).catch(() => {});
    }

    const nextPage =
      payload.meta?.pagination?.next !== undefined
        ? payload.meta.pagination.next
        : items.length === pageSize
          ? page + 1
          : null;

    return { items, page, nextPage, fromCache: false };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Tiempo de espera agotado al consultar razas de perros.');
    }
    throw error instanceof Error ? error : new Error('Error al cargar razas de perros.');
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchAllDogBreedNames(): Promise<string[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch('https://dog.ceo/api/breeds/list/all', {
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`No se pudo consultar el listado de razas (código ${response.status}).`);
    }

    const payload = (await response.json()) as DogCeoListResponse;
    const map = payload.message ?? {};
    const namesSet = new Set<string>();
    const paths: Record<string, string> = {};

    Object.entries(map).forEach(([breed, subBreeds]) => {
      const mainLabel = capitalizeWords(breed);
      if (Array.isArray(subBreeds) && subBreeds.length > 0) {
        subBreeds.forEach((sub) => {
          const label = `${capitalizeWords(sub)} ${mainLabel}`;
          namesSet.add(label);
          paths[label.toLowerCase()] = `${breed}/${sub}`;
        });
      } else {
        namesSet.add(mainLabel);
        paths[mainLabel.toLowerCase()] = breed;
      }
    });

    dogBreedPathMap = paths;
    const sorted = Array.from(namesSet).sort((a, b) => a.localeCompare(b, 'es'));
    const result = ['Mestizo / Criollo', ...sorted];

    await Promise.all([
      AsyncStorage.setItem(DOG_NAMES_CACHE_KEY, JSON.stringify(result)).catch(() => {}),
      AsyncStorage.setItem(DOG_PATHS_CACHE_KEY, JSON.stringify(paths)).catch(() => {}),
    ]);
    return result;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Tiempo de espera agotado al cargar razas.');
    }
    throw error instanceof Error ? error : new Error('Error al cargar listado de razas.');
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchCatBreedsFallback(signal: AbortSignal): Promise<PetBreed[]> {
  const response = await fetch('https://catfact.ninja/breeds?limit=100', { signal });
  if (!response.ok) {
    throw new Error(`No se pudo cargar la guía de razas felinas (código ${response.status}).`);
  }

  const payload = (await response.json()) as CatFactBreedsResponse;
  const rawItems = Array.isArray(payload.data) ? payload.data : [];

  return rawItems
    .filter((item) => Boolean(item.breed?.trim()))
    .map((item, idx) => {
      const name = item.breed!.trim();
      const origin = item.country?.trim() || item.origin?.trim() || 'Origen diverso';
      const coat = item.coat?.trim() || 'Corto / Medio';
      const pattern = item.pattern?.trim() || 'Variado';

      return {
        id: `cat-${idx}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        species: 'GATO' as const,
        name,
        origin,
        coat,
        pattern,
        description: `Raza felina asociada a ${origin}. Presenta pelaje ${coat.toLowerCase()} con patrón ${pattern.toLowerCase()}.`,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

export async function fetchCatBreeds(): Promise<PetBreed[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    let items: PetBreed[] | null = null;

    try {
      const response = await fetch('https://api.thecatapi.com/v1/breeds', {
        headers: { 'x-api-key': 'DEMO-API-KEY' },
        signal: controller.signal,
      });
      if (response.ok) {
        const rawItems = (await response.json()) as TheCatApiBreedItem[];
        if (Array.isArray(rawItems) && rawItems.length > 0) {
          items = rawItems
            .filter((item) => Boolean(item.name?.trim()))
            .map((item) => {
              const name = item.name!.trim();
              const origin = item.origin?.trim() || undefined;
              const coat = translateCatCoatGroup(item.breed_group);
              const imageUrl =
                item.image?.url ||
                (item.reference_image_id
                  ? `https://cdn2.thecatapi.com/images/${item.reference_image_id}.jpg`
                  : undefined);

              return {
                id: `cat-${item.id}`,
                species: 'GATO' as const,
                name,
                origin,
                coat,
                lifeSpan: normalizeRange(item.life_span, 'años'),
                weightRange: normalizeRange(item.weight?.metric, 'kg'),
                heightRange: normalizeRange(item.height?.metric, 'cm'),
                temperament: item.temperament?.trim() || undefined,
                hypoallergenic: item.hypoallergenic === 1 ? true : undefined,
                description:
                  item.description?.trim() ||
                  `Raza felina${origin ? ` originaria de ${origin}` : ''}${
                    coat ? ` con pelaje ${coat.toLowerCase()}` : ''
                  }.`,
                imageUrl,
              };
            })
            .sort((a, b) => {
              const aHasImg = Boolean(a.imageUrl);
              const bHasImg = Boolean(b.imageUrl);
              if (aHasImg !== bHasImg) return aHasImg ? -1 : 1;
              return a.name.localeCompare(b.name, 'es');
            });
        }
      }
    } catch (primaryErr) {
      if (primaryErr instanceof Error && primaryErr.name === 'AbortError') {
        throw primaryErr;
      }
    }

    if (!items || items.length === 0) {
      items = await fetchCatBreedsFallback(controller.signal);
    }

    if (items.length > 0) {
      await AsyncStorage.setItem(CAT_BREEDS_CACHE_KEY, JSON.stringify(items)).catch(() => {});
    }

    return items;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Tiempo de espera agotado al consultar razas de gatos.');
    }
    throw error instanceof Error ? error : new Error('Error al cargar razas de gatos.');
  } finally {
    clearTimeout(timeout);
  }
}

async function getOrLoadDogPathMap(): Promise<Record<string, string>> {
  if (dogBreedPathMap) return dogBreedPathMap;
  try {
    const raw = await AsyncStorage.getItem(DOG_PATHS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, string>;
      if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
        dogBreedPathMap = parsed;
        return parsed;
      }
    }
  } catch {}

  try {
    await fetchAllDogBreedNames();
  } catch {}
  return dogBreedPathMap ?? {};
}

async function lookupDogBreedPhoto(breedName: string): Promise<string | null> {
  const norm = breedName.trim().toLowerCase();

  const cachedDogs = await getCachedDogBreeds();
  const dogApiMatch = cachedDogs.find((b) => b.name.trim().toLowerCase() === norm);
  if (dogApiMatch?.imageUrl) {
    rememberBreedImageUrl('PERRO', breedName, dogApiMatch.imageUrl);
    return dogApiMatch.imageUrl;
  }

  const pathMap = await getOrLoadDogPathMap();
  let apiPath = pathMap[norm];
  if (!apiPath) {
    const tokens = norm.split(/\s+/).filter(Boolean);
    if (tokens.length === 2) {
      apiPath = pathMap[`${tokens[1]} ${tokens[0]}`] ?? `${tokens[1]}/${tokens[0]}`;
    } else if (tokens.length === 1) {
      apiPath = tokens[0];
    }
  }

  if (!apiPath) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PHOTO_LOOKUP_TIMEOUT_MS);
  try {
    const response = await fetch(`https://dog.ceo/api/breed/${apiPath}/images`, {
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as { status?: string; message?: string[] };
    const url =
      payload.status === 'success' && Array.isArray(payload.message)
        ? payload.message[0]
        : undefined;
    if (url) {
      rememberBreedImageUrl('PERRO', breedName, url);
      return url;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function resolveBreedImageUrl(
  species?: Species,
  breedName?: string,
): Promise<string | null> {
  if ((species !== 'PERRO' && species !== 'GATO') || !breedName) return null;
  if (isGenericMixedBreed(breedName)) return null;

  await hydrateBreedPhotoMap();

  const key = normalizeBreedKey(species, breedName);
  if (breedPhotoMemory.has(key)) {
    return breedPhotoMemory.get(key) ?? null;
  }

  const pending = inFlightPhotoLookups.get(key);
  if (pending) return pending;

  const lookupPromise = (async (): Promise<string | null> => {
    try {
      if (species === 'GATO') {
        const norm = breedName.trim().toLowerCase();
        let cats = await getCachedCatBreeds();
        let match = cats.find((c) => c.name.trim().toLowerCase() === norm);
        if (!match) {
          try {
            cats = await fetchCatBreeds();
            match = cats.find((c) => c.name.trim().toLowerCase() === norm);
          } catch {}
        }
        const url = match?.imageUrl ?? null;
        if (url) {
          rememberBreedImageUrl('GATO', breedName, url);
        } else {
          breedPhotoMemory.set(key, null);
        }
        return url;
      }

      const dogUrl = await lookupDogBreedPhoto(breedName);
      if (!dogUrl) {
        breedPhotoMemory.set(key, null);
      }
      return dogUrl;
    } finally {
      inFlightPhotoLookups.delete(key);
    }
  })();

  inFlightPhotoLookups.set(key, lookupPromise);
  return lookupPromise;
}
