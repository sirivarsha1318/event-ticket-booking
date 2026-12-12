/**
 * The app's source of "now".
 * Code that depends on the current time calls clock.now() instead of new Date(),
 * so tests can fix the time with jest.spyOn(clock, 'now').
 */
export const clock = {
  now: (): Date => new Date(),
};
