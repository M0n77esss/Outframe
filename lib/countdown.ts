export const TIME_ZONE = "America/Bogota";

export type TimeParts = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** true cuando la fecha objetivo ya pasó. */
  done: boolean;
};

/** Descompone el tiempo que falta hasta `target` (ms epoch) desde `now` (ms epoch). */
export function getTimeParts(target: number, now: number): TimeParts {
  const diff = Math.max(0, Math.floor((target - now) / 1000));
  return {
    days: Math.floor(diff / 86_400),
    hours: Math.floor((diff % 86_400) / 3_600),
    minutes: Math.floor((diff % 3_600) / 60),
    seconds: diff % 60,
    done: target - now <= 0,
  };
}

/** "21 de noviembre, 8:00 p. m." en hora de Colombia. */
export function formatDropDate(target: Date | string | number): string {
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(target));
}

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}
