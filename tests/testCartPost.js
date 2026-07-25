async function test() {
    try {
        const res = await fetch('http://localhost:5000/api/carts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                products: [{
                    productId: '64a9c6b6c0e9d6a3f1234567',
                    productVariantStockId: '64a9c6b6c0e9d6a3f1234568',
                    quantityOrderedByUser: 2
                }]
            })
        });
        const text = await res.text();
        console.log("Status:", res.status);
        console.log(text);
    } catch(err) {
        console.error(err.message);
    }
}
test();
