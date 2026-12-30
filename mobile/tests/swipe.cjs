module.exports = async function swipe(page, up = true) {
  const {width,height} = page.viewportSize();
  const y = height*(up?0.61:0.39);
  await page.mouse.move(width/2,y);
  await page.mouse.down();
  await page.mouse.move(width/2, height-y, {steps:12});
  await page.mouse.up();
};
