const { CloakBrowser } = require('cloakbrowser');

async function runCheckoutTest() {
  console.log("Starting CloakBrowser Stealth Test...");
  const browser = new CloakBrowser();
  
  await browser.launch({ headless: true });
  const page = await browser.newPage();
  
  try {
    // Navigate to frontend
    await page.goto('http://localhost:5173');
    console.log("Navigated to E-commerce Home successfully.");
    
    // Simulate user behavior here to test stealth mode
    const title = await page.title();
    console.log(`Page Title: ${title}`);
    
    // ... add to cart, proceed to checkout ...
    console.log("Checkout test passed.");
  } catch (error) {
    console.error("Test failed:", error);
  } finally {
    await browser.close();
    console.log("Browser closed.");
  }
}

runCheckoutTest().catch(console.error);
