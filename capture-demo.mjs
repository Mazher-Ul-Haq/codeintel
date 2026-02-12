import puppeteer from 'puppeteer';
import GIFEncoder from 'gif-encoder-2';
import sharp from 'sharp';
import { createWriteStream } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const WIDTH = 1280;
const HEIGHT = 800;
const FRAMES = 40;          // total frames to capture
const CAPTURE_DELAY = 150;  // ms between frame captures
const GIF_DELAY = 120;      // ms between frames in output GIF

async function captureGif() {
  console.log('🚀 Launching headless browser...');
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: WIDTH, height: HEIGHT });

  console.log('📄 Loading CodeIntel dashboard...');
  await page.goto('http://localhost:3000', { waitUntil: 'networkidle0', timeout: 30000 });

  // Wait for animations to start rendering
  await new Promise(r => setTimeout(r, 2000));

  console.log(`📸 Capturing ${FRAMES} frames...`);
  const encoder = new GIFEncoder(WIDTH, HEIGHT, 'neuquant', true);
  encoder.setDelay(GIF_DELAY);
  encoder.setRepeat(0);       // loop forever
  encoder.setQuality(10);     // lower = better quality (but slower)
  encoder.setTransparent(null);

  const outputPath = resolve(__dirname, 'demo.gif');
  const writeStream = createWriteStream(outputPath);
  encoder.createReadStream().pipe(writeStream);
  encoder.start();

  for (let i = 0; i < FRAMES; i++) {
    // Capture screenshot as PNG buffer
    const screenshotBuffer = await page.screenshot({ type: 'png' });

    // Convert to raw RGBA pixels using sharp
    const { data } = await sharp(screenshotBuffer)
      .resize(WIDTH, HEIGHT)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    encoder.addFrame(data);
    process.stdout.write(`\r  Frame ${i + 1}/${FRAMES}`);

    // Scroll down gradually to show the full page
    if (i === 10) {
      await page.evaluate(() => window.scrollBy({ top: 300, behavior: 'smooth' }));
    }
    if (i === 20) {
      await page.evaluate(() => window.scrollBy({ top: 300, behavior: 'smooth' }));
    }
    if (i === 30) {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    }

    await new Promise(r => setTimeout(r, CAPTURE_DELAY));
  }

  console.log('\n🎬 Encoding GIF...');
  encoder.finish();
  await browser.close();

  await new Promise(r => writeStream.on('finish', r));
  console.log(`✅ GIF saved to: ${outputPath}`);
}

captureGif().catch(err => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
