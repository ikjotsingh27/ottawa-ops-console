/* Longitude and latitude to map units. The city is 1000 wide and 737 high. */
export const project=(lon,lat)=>[(lon+76.3556)*0.704015*1280.816,(45.5371-lat)*1280.816];
