/**
 * Script inline para <head>: marca <html> con .motion-ok antes del primer pintado si el usuario
 * no pidió reducir el movimiento. Los estados iniciales ocultos de las animaciones dependen de esa
 * clase, así que sin JS o con movimiento reducido todo se ve desde el principio.
 */
export const MOTION_BOOT_SCRIPT =
  "(function(){try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.classList.add('motion-ok')}}catch(e){}})();";
