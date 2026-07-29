const fs = require("fs");

function esc(v) {
  return '"' + String(v).replace(/"/g, '""') + '"';
}

function row(pn, pd, cat, brand, style, isNew, cn, ch, img, isPrim, sn, sku, vp, sq) {
  return [esc(pn), esc(pd), esc(cat), esc(brand), esc(style), String(isNew), esc(cn), esc(ch), esc(img), String(isPrim), esc(sn), esc(sku), vp, sq].join(",");
}

const rows = [
  "productName,productDescription,category,brand,style,isNewArrival,colorName,colorHex,imageUrl,isPrimaryImage,sizeName,sku,variantPrice,stockQuantity"
];

function add(pn, pd, cat, brand, style, isNew, cn, ch, img, isPrim, sizes) {
  for (const s of sizes) {
    rows.push(row(pn, pd, cat, brand, style, isNew, cn, ch, img, isPrim, s[0], s[1], s[2], s[3]));
  }
}

// ===== 1. Classic White Oxford Shirt =====
add("Classic White Oxford Shirt","A timeless white oxford shirt crafted from 100% premium cotton.","Shirts","Ralph Lauren","Formal",true,"White","#FFFFFF","https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800",true,[["S","RL-OXWHT-S",29.99,28],["M","RL-OXWHT-M",29.99,41],["L","RL-OXWHT-L",29.99,14],["XL","RL-OXWHT-XL",29.99,11]]);
add("Classic White Oxford Shirt","A timeless white oxford shirt crafted from 100% premium cotton.","Shirts","Ralph Lauren","Formal",true,"Navy Blue","#1B3A6B","https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800",false,[["S","RL-OXNAV-S",29.99,49],["M","RL-OXNAV-M",29.99,31],["L","RL-OXNAV-L",29.99,19],["XL","RL-OXNAV-XL",29.99,23]]);

// ===== 2. Urban Slim Fit Chinos =====
add("Urban Slim Fit Chinos","Modern slim-fit chinos made from a comfortable cotton-stretch blend.","Pants","Levi's","Casual",false,"Khaki","#C3A87A","https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=800",true,[["S","LV-CHKHA-S",34.5,35],["M","LV-CHKHA-M",34.5,32],["L","LV-CHKHA-L",34.5,25],["XL","LV-CHKHA-XL",34.5,49]]);
add("Urban Slim Fit Chinos","Modern slim-fit chinos made from a comfortable cotton-stretch blend.","Pants","Levi's","Casual",false,"Olive Green","#4A5C3C","https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=800",false,[["S","LV-CHOLV-S",34.5,49],["M","LV-CHOLV-M",34.5,45],["L","LV-CHOLV-L",34.5,42],["XL","LV-CHOLV-XL",34.5,19]]);
add("Urban Slim Fit Chinos","Modern slim-fit chinos made from a comfortable cotton-stretch blend.","Pants","Levi's","Casual",false,"Charcoal Gray","#4A4A4A","https://images.unsplash.com/photo-1542272454315-4c01d7abdf4a?w=800",false,[["S","LV-CHCHA-S",34.5,40],["M","LV-CHCHA-M",34.5,43],["L","LV-CHCHA-L",34.5,21],["XL","LV-CHCHA-XL",34.5,30]]);

// ===== 3. Pro-Fit Athletic Joggers =====
add("Pro-Fit Athletic Joggers","High-performance joggers engineered for gym workouts and active lifestyles.","Pants","Nike","Gym",true,"Jet Black","#0D0D0D","https://images.unsplash.com/photo-1556821840-3a63f15732ce?w=800",true,[["S","NK-JGBLK-S",39.99,30],["M","NK-JGBLK-M",39.99,41],["L","NK-JGBLK-L",39.99,45],["XL","NK-JGBLK-XL",39.99,10]]);
add("Pro-Fit Athletic Joggers","High-performance joggers engineered for gym workouts and active lifestyles.","Pants","Nike","Gym",true,"Dark Gray","#555555","https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800",false,[["S","NK-JGDGY-S",39.99,41],["M","NK-JGDGY-M",39.99,17],["L","NK-JGDGY-L",39.99,15],["XL","NK-JGDGY-XL",39.99,27]]);

// ===== 4. Luxe Velvet Blazer =====
add("Luxe Velvet Blazer","A statement evening blazer in rich velvet fabric. Tailored silhouette.","Jackets","Versace","Party,Formal",true,"Deep Burgundy","#800020","https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800",true,[["S","VR-BLBUR-S",149,18],["M","VR-BLBUR-M",149,41],["L","VR-BLBUR-L",149,45],["XL","VR-BLBUR-XL",149,39]]);
add("Luxe Velvet Blazer","A statement evening blazer in rich velvet fabric. Tailored silhouette.","Jackets","Versace","Party,Formal",true,"Midnight Black","#0A0A0A","https://images.unsplash.com/photo-1585386959984-a4155224a1ad?w=800",false,[["S","VR-BLBLK-S",149,11],["M","VR-BLBLK-M",149,19],["L","VR-BLBLK-L",149,19],["XL","VR-BLBLK-XL",149,25]]);

// ===== 5. Essential Crew-Neck Tee =====
add("Essential Crew-Neck Tee","A wardrobe staple crafted from 180 GSM combed cotton.","T-Shirts","H&M","Casual",false,"Pure White","#F5F5F5","https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800",true,[["S","HM-TEWHT-S",12.99,18],["M","HM-TEWHT-M",12.99,15],["L","HM-TEWHT-L",12.99,36],["XL","HM-TEWHT-XL",12.99,28]]);
add("Essential Crew-Neck Tee","A wardrobe staple crafted from 180 GSM combed cotton.","T-Shirts","H&M","Casual",false,"Jet Black","#0D0D0D","https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800",false,[["S","HM-TEBLK-S",12.99,37],["M","HM-TEBLK-M",12.99,23],["L","HM-TEBLK-L",12.99,23],["XL","HM-TEBLK-XL",12.99,14]]);
add("Essential Crew-Neck Tee","A wardrobe staple crafted from 180 GSM combed cotton.","T-Shirts","H&M","Casual",false,"Sky Blue","#87CEEB","https://images.unsplash.com/photo-1562157873-818bc0726f68?w=800",false,[["S","HM-TESKY-S",12.99,33],["M","HM-TESKY-M",12.99,43],["L","HM-TESKY-L",12.99,21],["XL","HM-TESKY-XL",12.99,40]]);

// ===== 6. Skinny Stretch Jeans =====
add("Skinny Stretch Jeans","Our best-selling skinny jeans in a four-way stretch denim fabric.","Jeans","Levi's","Casual,Party",false,"Indigo Blue","#3A5795","https://images.unsplash.com/photo-1542272604-787c3835535d?w=800",true,[["S","LV-JNIND-S",44.9,43],["M","LV-JNIND-M",44.9,41],["L","LV-JNIND-L",44.9,18],["XL","LV-JNIND-XL",44.9,24]]);
add("Skinny Stretch Jeans","Our best-selling skinny jeans in a four-way stretch denim fabric.","Jeans","Levi's","Casual,Party",false,"Washed Black","#2C2C2C","https://images.unsplash.com/photo-1475178626620-a4d074967452?w=800",false,[["S","LV-JNWBL-S",44.9,12],["M","LV-JNWBL-M",44.9,32],["L","LV-JNWBL-L",44.9,32],["XL","LV-JNWBL-XL",44.9,49]]);

// ===== 7. Classic Denim Jacket =====
add("Classic Denim Jacket","A rugged, classic denim jacket perfect for layering. Made with durable cotton.","Jackets","Levi's","Casual",true,"Light Wash","#A0B2C6","https://images.unsplash.com/photo-1495105787522-5334e3ffa0efa?w=800",true,[["S","LV-DJLT-S",55,12],["M","LV-DJLT-M",55,17],["L","LV-DJLT-L",55,40],["XL","LV-DJLT-XL",55,43]]);
add("Classic Denim Jacket","A rugged, classic denim jacket perfect for layering. Made with durable cotton.","Jackets","Levi's","Casual",true,"Dark Wash","#2A3439","https://images.unsplash.com/photo-1576871337622-98d48d1cf531?w=800",false,[["S","LV-DJDK-S",55,38],["M","LV-DJDK-M",55,13],["L","LV-DJDK-L",55,23],["XL","LV-DJDK-XL",55,32]]);

// ===== 8. Vintage Graphic T-Shirt =====
add("Vintage Graphic T-Shirt","Soft cotton t-shirt with a vintage-inspired graphic print.","T-Shirts","Zara","Casual",false,"Heather Gray","#9B9B9B","https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800",true,[["S","ZA-GRGRY-S",18.5,33],["M","ZA-GRGRY-M",18.5,27],["L","ZA-GRGRY-L",18.5,40],["XL","ZA-GRGRY-XL",18.5,40]]);
add("Vintage Graphic T-Shirt","Soft cotton t-shirt with a vintage-inspired graphic print.","T-Shirts","Zara","Casual",false,"Faded Black","#2F2F2F","https://images.unsplash.com/photo-1503341455253-b2e723bb3dbb?w=800",false,[["S","ZA-GRBLK-S",18.5,21],["M","ZA-GRBLK-M",18.5,10],["L","ZA-GRBLK-L",18.5,15],["XL","ZA-GRBLK-XL",18.5,41]]);

// ===== 9. Utility Cargo Pants =====
add("Utility Cargo Pants","Durable cargo pants with multiple functional pockets and a relaxed fit.","Pants","Carhartt","Casual",true,"Desert Sand","#D4C4A8","https://images.unsplash.com/photo-1517438476312-10d79c077509?w=800",true,[["S","CH-CGSND-S",42,30],["M","CH-CGSND-M",42,15],["L","CH-CGSND-L",42,49],["XL","CH-CGSND-XL",42,35]]);
add("Utility Cargo Pants","Durable cargo pants with multiple functional pockets and a relaxed fit.","Pants","Carhartt","Casual",true,"Camo Green","#5B6E53","https://images.unsplash.com/photo-1605022600390-071c6f969eb2?w=800",false,[["S","CH-CGCAM-S",42,30],["M","CH-CGCAM-M",42,39],["L","CH-CGCAM-L",42,33],["XL","CH-CGCAM-XL",42,19]]);

// ===== 10. Premium Pique Polo =====
add("Premium Pique Polo","Classic polo shirt made from breathable cotton pique fabric.","Shirts","Polo Ralph Lauren","Casual,Formal",false,"Crimson Red","#990000","https://images.unsplash.com/photo-1581655353564-df123a1eb820?w=800",true,[["S","PRL-PLRED-S",34.99,27],["M","PRL-PLRED-M",34.99,19],["L","PRL-PLRED-L",34.99,44],["XL","PRL-PLRED-XL",34.99,46]]);
add("Premium Pique Polo","Classic polo shirt made from breathable cotton pique fabric.","Shirts","Polo Ralph Lauren","Casual,Formal",false,"Forest Green","#228B22","https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?w=800",false,[["S","PRL-PLGRN-S",34.99,10],["M","PRL-PLGRN-M",34.99,17],["L","PRL-PLGRN-L",34.99,17],["XL","PRL-PLGRN-XL",34.99,41]]);

// ===== 11. Lightweight Puffer Jacket =====
add("Lightweight Puffer Jacket","Packable and warm puffer jacket, perfect for transitional weather.","Jackets","The North Face","Casual",true,"Matte Black","#111111","https://images.unsplash.com/photo-1545594861-3bef4369f76f?w=800",true,[["S","TNF-PFBLK-S",89.99,42],["M","TNF-PFBLK-M",89.99,39],["L","TNF-PFBLK-L",89.99,36],["XL","TNF-PFBLK-XL",89.99,28]]);
add("Lightweight Puffer Jacket","Packable and warm puffer jacket, perfect for transitional weather.","Jackets","The North Face","Casual",true,"Electric Blue","#0000FF","https://images.unsplash.com/photo-1559551409-dadc959f76b8?w=800",false,[["S","TNF-PFBLU-S",89.99,11],["M","TNF-PFBLU-M",89.99,24],["L","TNF-PFBLU-L",89.99,23],["XL","TNF-PFBLU-XL",89.99,48]]);

// ===== 12. Merino Wool V-Neck Sweater =====
add("Merino Wool V-Neck Sweater","Soft and luxurious merino wool sweater with a classic v-neckline.","Sweaters","Brooks Brothers","Formal",false,"Camel","#C19A6B","https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=800",true,[["S","BB-SWCML-S",49.99,38],["M","BB-SWCML-M",49.99,47],["L","BB-SWCML-L",49.99,31],["XL","BB-SWCML-XL",49.99,42]]);
add("Merino Wool V-Neck Sweater","Soft and luxurious merino wool sweater with a classic v-neckline.","Sweaters","Brooks Brothers","Formal",false,"Navy Blue","#1B3A6B","https://images.unsplash.com/photo-1611312449408-fcece27cdbb1?w=800",false,[["S","BB-SWNAV-S",49.99,29],["M","BB-SWNAV-M",49.99,18],["L","BB-SWNAV-L",49.99,29],["XL","BB-SWNAV-XL",49.99,15]]);

// ===== 13. Distressed Denim Shorts =====
add("Distressed Denim Shorts","Casual summer shorts with distressed details and frayed hems.","Shorts","Hollister","Casual",true,"Light Blue","#ADD8E6","https://images.unsplash.com/photo-1591195853828-11db59a44f6b?w=800",true,[["S","HL-DSLT-S",29.5,48],["M","HL-DSLT-M",29.5,29],["L","HL-DSLT-L",29.5,35],["XL","HL-DSLT-XL",29.5,13]]);
add("Distressed Denim Shorts","Casual summer shorts with distressed details and frayed hems.","Shorts","Hollister","Casual",true,"Acid Wash","#8B9DAA","https://images.unsplash.com/photo-1565692154953-5abb1c44ae63?w=800",false,[["S","HL-DSACD-S",29.5,25],["M","HL-DSACD-M",29.5,35],["L","HL-DSACD-L",29.5,29],["XL","HL-DSACD-XL",29.5,24]]);

// ===== 14. Running Windbreaker =====
add("Running Windbreaker","Ultralight, water-resistant windbreaker jacket for outdoor runs.","Jackets","Under Armour","Gym",false,"Neon Yellow","#FFFF33","https://images.unsplash.com/photo-1544923246-77307dd270b9?w=800",true,[["S","UA-WBNYN-S",45,45],["M","UA-WBNYN-M",45,35],["L","UA-WBNYN-L",45,23],["XL","UA-WBNYN-XL",45,25]]);
add("Running Windbreaker","Ultralight, water-resistant windbreaker jacket for outdoor runs.","Jackets","Under Armour","Gym",false,"Silver Reflective","#C0C0C0","https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800",false,[["S","UA-WBSLV-S",45,13],["M","UA-WBSLV-M",45,26],["L","UA-WBSLV-L",45,41],["XL","UA-WBSLV-XL",45,19]]);

// ===== 15. Classic Linen Blend Shirt =====
add("Classic Linen Blend Shirt","Breathable linen-cotton blend shirt for warm weather styling.","Shirts","Tommy Hilfiger","Casual",true,"Beige","#F5F5DC","https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800",true,[["S","TH-LNBGE-S",39.99,21],["M","TH-LNBGE-M",39.99,24],["L","TH-LNBGE-L",39.99,38],["XL","TH-LNBGE-XL",39.99,26]]);
add("Classic Linen Blend Shirt","Breathable linen-cotton blend shirt for warm weather styling.","Shirts","Tommy Hilfiger","Casual",true,"Light Pink","#FFB6C1","https://images.unsplash.com/photo-1598033129183-c4f50c736e10?w=800",false,[["S","TH-LNPKN-S",39.99,10],["M","TH-LNPKN-M",39.99,37],["L","TH-LNPKN-L",39.99,42],["XL","TH-LNPKN-XL",39.99,18]]);

// ===== 16. Fleece Pullover Hoodie =====
add("Fleece Pullover Hoodie","Cozy oversized fleece hoodie with a front kangaroo pocket.","Sweatshirts","Champion","Casual,Gym",false,"Heather Grey","#808080","https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=800",true,[["S","CH-HDGRY-S",40,19],["M","CH-HDGRY-M",40,35],["L","CH-HDGRY-L",40,40],["XL","CH-HDGRY-XL",40,26]]);
add("Fleece Pullover Hoodie","Cozy oversized fleece hoodie with a front kangaroo pocket.","Sweatshirts","Champion","Casual,Gym",false,"Maroon","#800000","https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?w=800",false,[["S","CH-HDMRN-S",40,31],["M","CH-HDMRN-M",40,16],["L","CH-HDMRN-L",40,18],["XL","CH-HDMRN-XL",40,44]]);

// ===== 17. Tailored Dress Trousers =====
add("Tailored Dress Trousers","Elegant tailored trousers featuring a sharp crease and wool blend.","Pants","Hugo Boss","Formal",true,"Navy","#000080","https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800",true,[["S","HB-TRNAV-S",89,43],["M","HB-TRNAV-M",89,45],["L","HB-TRNAV-L",89,44],["XL","HB-TRNAV-XL",89,35]]);
add("Tailored Dress Trousers","Elegant tailored trousers featuring a sharp crease and wool blend.","Pants","Hugo Boss","Formal",true,"Black","#000000","https://images.unsplash.com/photo-1556821840-3a63f15732ce?w=800",false,[["S","HB-TRBLK-S",89,22],["M","HB-TRBLK-M",89,12],["L","HB-TRBLK-L",89,30],["XL","HB-TRBLK-XL",89,21]]);

// ===== 18. Chunky Knit Cardigan =====
add("Chunky Knit Cardigan","Warm, chunky knit cardigan with a shawl collar and wooden buttons.","Sweaters","American Eagle","Casual",false,"Oatmeal","#EAE0C8","https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=800",true,[["S","AE-CDOAT-S",54.5,15],["M","AE-CDOAT-M",54.5,25],["L","AE-CDOAT-L",54.5,36],["XL","AE-CDOAT-XL",54.5,24]]);
add("Chunky Knit Cardigan","Warm, chunky knit cardigan with a shawl collar and wooden buttons.","Sweaters","American Eagle","Casual",false,"Olive","#808000","https://images.unsplash.com/photo-1611312449408-fcece27cdbb1?w=800",false,[["S","AE-CDOLV-S",54.5,15],["M","AE-CDOLV-M",54.5,12],["L","AE-CDOLV-L",54.5,14],["XL","AE-CDOLV-XL",54.5,22]]);

// ===== 19. Swim Trunks with Pattern =====
add("Swim Trunks with Pattern","Quick-drying swim trunks featuring a bold tropical pattern.","Shorts","Quiksilver","Casual",true,"Tropical Blue","#00CED1","https://images.unsplash.com/photo-1591195853828-11db59a44f6b?w=800",true,[["S","QS-SWBLU-S",29,37],["M","QS-SWBLU-M",29,36],["L","QS-SWBLU-L",29,34],["XL","QS-SWBLU-XL",29,37]]);
add("Swim Trunks with Pattern","Quick-drying swim trunks featuring a bold tropical pattern.","Shorts","Quiksilver","Casual",true,"Sunset Orange","#FD5E53","https://images.unsplash.com/photo-1565692154953-5abb1c44ae63?w=800",false,[["S","QS-SWORG-S",29,29],["M","QS-SWORG-M",29,30],["L","QS-SWORG-L",29,12],["XL","QS-SWORG-XL",29,47]]);

// ===== 20. Tech Fleece Zip-Up =====
add("Tech Fleece Zip-Up","Modern zip-up jacket made from lightweight tech fleece for optimal warmth.","Jackets","Nike","Gym,Casual",false,"Black/Grey","#222222","https://images.unsplash.com/photo-1544923246-77307dd270b9?w=800",true,[["S","NK-TFBG-S",65,25],["M","NK-TFBG-M",65,37],["L","NK-TFBG-L",65,40],["XL","NK-TFBG-XL",65,19]]);
add("Tech Fleece Zip-Up","Modern zip-up jacket made from lightweight tech fleece for optimal warmth.","Jackets","Nike","Gym,Casual",false,"Red/Black","#8B0000","https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800",false,[["S","NK-TFRB-S",65,48],["M","NK-TFRB-M",65,10],["L","NK-TFRB-L",65,44],["XL","NK-TFRB-XL",65,49]]);

// ===== 21. Cashmere Blend Overcoat =====
add("Cashmere Blend Overcoat","Luxurious cashmere-blend overcoat with a tailored fit and notched lapels.","Jackets","Burberry","Formal",true,"Camel","#C19A6B","https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=800",true,[["S","BB-OCML-S",199.99,20],["M","BB-OCML-M",199.99,35],["L","BB-OCML-L",199.99,28],["XL","BB-OCML-XL",199.99,15]]);
add("Cashmere Blend Overcoat","Luxurious cashmere-blend overcoat with a tailored fit and notched lapels.","Jackets","Burberry","Formal",true,"Black","#000000","https://images.unsplash.com/photo-1539533113208-f6df8cc8b543?w=800",false,[["S","BB-OCBLK-S",199.99,18],["M","BB-OCBLK-M",199.99,22],["L","BB-OCBLK-L",199.99,30],["XL","BB-OCBLK-XL",199.99,12]]);

// ===== 22. Slim Fit Button-Down Shirt =====
add("Slim Fit Button-Down Shirt","Crisp slim-fit button-down shirt in premium cotton poplin.","Shirts","Calvin Klein","Formal",false,"Crisp White","#F0F0F0","https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800",true,[["S","CK-BDWHT-S",32.99,30],["M","CK-BDWHT-M",32.99,45],["L","CK-BDWHT-L",32.99,38],["XL","CK-BDWHT-XL",32.99,20]]);
add("Slim Fit Button-Down Shirt","Crisp slim-fit button-down shirt in premium cotton poplin.","Shirts","Calvin Klein","Formal",false,"Pale Blue","#A8C5DA","https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800",false,[["S","CK-BDBLU-S",32.99,25],["M","CK-BDBLU-M",32.99,40],["L","CK-BDBLU-L",32.99,33],["XL","CK-BDBLU-XL",32.99,18]]);

// ===== 23. Zip-Up Hoodie =====
add("Zip-Up Hoodie","Sporty zip-up hoodie with adjustable drawstring hood and ribbed cuffs.","Sweatshirts","Nike","Casual,Gym",true,"Black","#0D0D0D","https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=800",true,[["S","NK-ZHBLK-S",39.99,28],["M","NK-ZHBLK-M",39.99,42],["L","NK-ZHBLK-L",39.99,35],["XL","NK-ZHBLK-XL",39.99,22]]);
add("Zip-Up Hoodie","Sporty zip-up hoodie with adjustable drawstring hood and ribbed cuffs.","Sweatshirts","Nike","Casual,Gym",true,"Dark Grey","#555555","https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?w=800",false,[["S","NK-ZHDGY-S",39.99,32],["M","NK-ZHDGY-M",39.99,38],["L","NK-ZHDGY-L",39.99,25],["XL","NK-ZHDGY-XL",39.99,15]]);

// ===== 24. Jogger Sweatpants =====
add("Jogger Sweatpants","Comfortable fleece-lined joggers with elastic cuffs and drawstring waist.","Pants","Adidas","Gym,Casual",true,"Dark Grey","#444444","https://images.unsplash.com/photo-1556821840-3a63f15732ce?w=800",true,[["S","AD-JPDGY-S",34.99,40],["M","AD-JPDGY-M",34.99,50],["L","AD-JPDGY-L",34.99,35],["XL","AD-JPDGY-XL",34.99,18]]);

// ===== 25. Leather Biker Jacket =====
add("Leather Biker Jacket","Genuine leather biker jacket with asymmetrical zip and snap lapels.","Jackets","Schott NYC","Casual,Party",true,"Brown","#6B3A2A","https://images.unsplash.com/photo-1520975954732-35dd22299614?w=800",true,[["S","SC-LJBRO-S",249.99,10],["M","SC-LJBRO-M",249.99,18],["L","SC-LJBRO-L",249.99,22],["XL","SC-LJBRO-XL",249.99,14]]);

// ===== 26. Chambray Work Shirt =====
add("Chambray Work Shirt","Classic chambray work shirt with a relaxed fit and chest pockets.","Shirts","Levi's","Casual",false,"Light Indigo","#6B8DB5","https://images.unsplash.com/photo-1598033129183-c4f50c736e10?w=800",true,[["S","LV-CBLUE-S",28.99,35],["M","LV-CBLUE-M",28.99,40],["L","LV-CBLUE-L",28.99,30],["XL","LV-CBLUE-XL",28.99,22]]);

// ===== 27. Canvas High-Top Sneakers =====
add("Canvas High-Top Sneakers","Iconic canvas high-top sneakers with rubber toe cap and vulcanized sole.","Shoes","Converse","Casual",true,"White","#F0F0F0","https://images.unsplash.com/photo-1607522370275-f14206abe5d3?w=800",true,[["7","CN-HTWHT-7",29.99,45],["8","CN-HTWHT-8",29.99,50],["9","CN-HTWHT-9",29.99,38],["10","CN-HTWHT-10",29.99,28]]);

// ===== 28. Cargo Shorts =====
add("Cargo Shorts","Durable cotton cargo shorts with multiple utility pockets.","Shorts","Columbia","Casual",true,"Khaki","#C3A87A","https://images.unsplash.com/photo-1565692154953-5abb1c44ae63?w=800",true,[["S","CL-CGKHA-S",32.99,30],["M","CL-CGKHA-M",32.99,42],["L","CL-CGKHA-L",32.99,35],["XL","CL-CGKHA-XL",32.99,20]]);

// ===== 29. Slim Fit Wool Blazer =====
add("Slim Fit Wool Blazer","Sharp tailored wool blazer with slim notch lapels and two-button closure.","Jackets","Hugo Boss","Formal",false,"Charcoal","#36454F","https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800",true,[["S","HB-BLCHA-S",149.99,15],["M","HB-BLCHA-M",149.99,28],["L","HB-BLCHA-L",149.99,32],["XL","HB-BLCHA-XL",149.99,18]]);

// ===== 30. Performance Tank Top =====
add("Performance Tank Top","Breathable moisture-wicking tank top for intense workouts.","T-Shirts","Under Armour","Gym",true,"Black","#0D0D0D","https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800",true,[["S","UA-TKBLK-S",14.99,42],["M","UA-TKBLK-M",14.99,50],["L","UA-TKBLK-L",14.99,38],["XL","UA-TKBLK-XL",14.99,25]]);

// ===== 31. Knit Cuffed Beanie =====
add("Knit Cuffed Beanie","Warm acrylic knit beanie with ribbed cuff and woven patch.","Accessories","Carhartt","Casual",true,"Black","#0D0D0D","https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?w=800",true,[["One Size","CH-BNBLK-OS",14.99,100]]);

fs.writeFileSync("scripts/products-import.csv", rows.join("\r\n") + "\r\n");
console.log("✅ Wrote " + rows.length + " rows (1 header + " + (rows.length - 1) + " data rows)");
