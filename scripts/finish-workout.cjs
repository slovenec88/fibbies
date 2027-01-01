// Advance a running player's clock, then let its normal timer process every
// boundary on resume. Using Next here would correctly skip the workout.
module.exports = async function finishWorkout(page) {
  await page.waitForSelector('#player:not([inert]) #pl-play');
  await page.evaluate(() => {
    const play = document.querySelector('#pl-play');
    if (document.querySelector('#player.paused')) play.click();
    const now = performance.now;
    const end = performance.now() + 3600000;
    performance.now = () => end;
    try {
      play.click(); // accumulate elapsed time
    } finally {
      performance.now = now;
    }
    play.click(); // resume and run the timer tick synchronously
  });
};
