// How much room the screen has. Upright phones put panels and cards across the full width; a phone on its side has hardly any height, so there they stand beside each other.
// The same limits are in app.css and ride.js.
export const low = () => innerHeight <= 500 && innerWidth >= 500;
export const narrow = () => innerWidth < 821 && !low();
export const small = () => innerWidth < 821 || low();
