import express from 'express';
import cors from 'cors';
import puppeteerExtra from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import chromium from '@sparticuz/chromium-min';
import { products } from './products.js';

puppeteerExtra.use(StealthPlugin());

const app = express();
app.use(cors());

async function updatePrices() {
  const browser = await puppeteerExtra.launch({
    args: chromium.args,
    defaultViewport: chromium.defaultViewport,
    executablePath: await chromium.executablePath(),
    headless: chromium.headless
  });

  const page = await browser.newPage();
  await page.setUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64)");

  const latestPrices = [];
  for (const p of products) {
    try {
      await page.goto(p.url, { waitUntil: 'networkidle2', timeout: 60000 });
      const priceText = await page.$eval(p.selector, el => el.innerText);
      const price = priceText.replace(/[^\d,]/g, "").replace(",", ".");
      latestPrices.push({ name: p.name, price: `${price} TL` });
    } catch (err) {
      latestPrices.push({ name: p.name, price: "Fiyat çekilemedi ❌" });
    }
  }
  await browser.close();
  return latestPrices;
}

app.get('/api/products', async (req, res) => {
  const prices = await updatePrices();
  res.json(prices);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
