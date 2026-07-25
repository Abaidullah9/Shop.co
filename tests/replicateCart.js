

async function run() {
    try {
        const r1 = await fetch('http://localhost:5000/api/users/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userEmail: 'admin@test.com', userPassword: 'password123' })
        });
        const loginData = await r1.json();
        const token = loginData.data.accessToken;

        console.log("Logged in:", !!token);

        // create size
        const r2 = await fetch('http://localhost:5000/api/sizes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ sizeName: "Z " + Date.now() })
        });
        const sizeId = (await r2.json()).data._id;

        // create color
        const r3 = await fetch('http://localhost:5000/api/colors', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ productColorName: "C " + Date.now(), hexCode: "#ffffff" })
        });
        const colorId = (await r3.json()).data._id;

        // create category
        const r4 = await fetch('http://localhost:5000/api/categories', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ categoryName: "Cat " + Date.now() })
        });
        const categoryId = (await r4.json()).data._id;

        // create brand
        const r5 = await fetch('http://localhost:5000/api/brands', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ brandName: "B " + Date.now() })
        });
        const brandId = (await r5.json()).data._id;

        // create product
        const r6 = await fetch('http://localhost:5000/api/products', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ productName: "P " + Date.now(), categoryId, brandId })
        });
        const productId = (await r6.json()).data._id;

        // create variant
        const r7 = await fetch('http://localhost:5000/api/productVariants', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ productId, colorId, sizeId, stockQuantity: 10, variantPrice: 100 })
        });
        const variantId = (await r7.json()).data._id;

        console.log("Variant created:", variantId);

        // add to cart
        const r8 = await fetch('http://localhost:5000/api/carts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({
                products: [{
                    productId,
                    productVariantStockId: variantId,
                    quantityOrderedByUser: 2
                }]
            })
        });
        
        console.log("Cart Status:", r8.status);
        console.log("Cart Response:", await r8.text());

    } catch(err) {
        console.error(err);
    }
}
run();
