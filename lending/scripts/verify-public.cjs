/* Reproducible public browser verification for production and development deployments. */
const { chromium } = require('playwright');

const urls = [
  process.env.REDBLUE_PROD_URL ?? 'https://just.m-br.ru/redblue/',
  process.env.REDBLUE_DEV_URL ?? 'https://just.m-br.ru/redblue-dev/',
];
const viewports = [
  { name: 'desktop', width: 1442, height: 1600 },
  { name: 'mobile', width: 390, height: 1500 },
];
const requiredLabels = ['Точка А', 'Нет барьеру!', 'Полезная лексика', 'Новые знакомства', 'Умение вести диалог', 'Точка Б'];

async function verify(page, url, viewport) {
  const failedResponses = [];
  page.on('response', (response) => {
    if (response.status() >= 400) failedResponses.push(`${response.status()} ${response.url()}`);
  });

  await page.goto(url, { waitUntil: 'networkidle' });
  const result = await page.evaluate((labels) => {
    const visible = (element) => {
      if (!element) return false;
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
    };
    const cards = [...document.querySelectorAll('.route-point, .route-card')];
    return {
      title: document.title,
      heading: document.querySelector('h1')?.textContent?.trim(),
      imagesLoaded: [...document.images].every((image) => image.complete && image.naturalWidth > 0),
      labelsFound: labels.every((label) => cards.some((card) => card.textContent?.trim() === label && visible(card))),
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  }, requiredLabels);

  const errors = [];
  if (failedResponses.length) errors.push(`failed responses: ${failedResponses.join(', ')}`);
  if (result.title !== 'RED & BLUE Talk') errors.push(`unexpected title: ${result.title}`);
  if (result.heading !== 'English') errors.push(`unexpected heading: ${result.heading}`);
  if (!result.imagesLoaded) errors.push('one or more images failed to load');
  if (!result.labelsFound) errors.push('one or more route labels are absent or hidden');
  if (result.horizontalOverflow) errors.push('horizontal overflow detected');
  if (errors.length) throw new Error(`${url} (${viewport.name}): ${errors.join('; ')}`);

  console.log(JSON.stringify({ url, viewport: viewport.name, ...result }));
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const url of urls) {
      for (const viewport of viewports) {
        const page = await browser.newPage({ viewport });
        try {
          await verify(page, url, viewport);
        } finally {
          await page.close();
        }
      }
    }
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
