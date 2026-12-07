import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  
  await page.setViewport({ width: 1280, height: 800 });

  console.log('Navigating to http://localhost:3000 ...');
  try {
    await page.goto('http://localhost:3000');
    console.log('Waiting 3 seconds...');
    await new Promise(r => setTimeout(r, 3000));
    
    await page.screenshot({ path: 'screenshot.png' });
    console.log('Screenshot saved to screenshot.png');
    
  } catch (e) {
    console.log('Goto failed', e);
  }
  await browser.close();
})();
