const fs = require("fs");

const newRows = [
  // 21. Cashmere Blend Overcoat
  `"Cashmere Blend Overcoat","Luxurious cashmere-blend overcoat with a tailored fit and notched lapels.","Jackets","Burberry","Formal",true,"Camel","#C19A6B","https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=800",true,"S","BB-OCML-S",199.99,20`,
  `"Cashmere Blend Overcoat","Luxurious cashmere-blend overcoat with a tailored fit and notched lapels.","Jackets","Burberry","Formal",true,"Camel","#C19A6B","https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=800",true,"M","BB-OCML-M",199.99,35`,
  `"Cashmere Blend Overcoat","Luxurious cashmere-blend overcoat with a tailored fit and notched lapels.","Jackets","Burberry","Formal",true,"Camel","#C19A6B","https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=800",true,"L","BB-OCML-L",199.99,28`,
  `"Cashmere Blend Overcoat","Luxurious cashmere-blend overcoat with a tailored fit and notched lapels.","Jackets","Burberry","Formal",true,"Camel","#C19A6B","https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=800",true,"XL","BB-OCML-XL",199.99,15`,
  `"Cashmere Blend Overcoat","Luxurious cashmere-blend overcoat with a tailored fit and notched lapels.","Jackets","Burberry","Formal",true,"Black","#000000","https://images.unsplash.com/photo-1539533113208-f6df8cc8b543?w=800",false,"S","BB-OCBLK-S",199.99,18`,
  `"Cashmere Blend Overcoat","Luxurious cashmere-blend overcoat with a tailored fit and notched lapels.","Jackets","Burberry","Formal",true,"Black","#000000","https://images.unsplash.com/photo-1539533113208-f6df8cc8b543?w=800",false,"M","BB-OCBLK-M",199.99,22`,
  `"Cashmere Blend Overcoat","Luxurious cashmere-blend overcoat with a tailored fit and notched lapels.","Jackets","Burberry","Formal",true,"Black","#000000","https://images.unsplash.com/photo-1539533113208-f6df8cc8b543?w=800",false,"L","BB-OCBLK-L",199.99,30`,
  `"Cashmere Blend Overcoat","Luxurious cashmere-blend overcoat with a tailored fit and notched lapels.","Jackets","Burberry","Formal",true,"Black","#000000","https://images.unsplash.com/photo-1539533113208-f6df8cc8b543?w=800",false,"XL","BB-OCBLK-XL",199.99,12`,

  // 22. Slim Fit Button-Down Shirt
  `"Slim Fit Button-Down Shirt","Crisp slim-fit button-down shirt in premium cotton poplin.","Shirts","Calvin Klein","Formal",false,"Crisp White","#F0F0F0","https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800",true,"S","CK-BDWHT-S",32.99,30`,
  `"Slim Fit Button-Down Shirt","Crisp slim-fit button-down shirt in premium cotton poplin.","Shirts","Calvin Klein","Formal",false,"Crisp White","#F0F0F0","https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800",true,"M","CK-BDWHT-M",32.99,45`,
  `"Slim Fit Button-Down Shirt","Crisp slim-fit button-down shirt in premium cotton poplin.","Shirts","Calvin Klein","Formal",false,"Crisp White","#F0F0F0","https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800",true,"L","CK-BDWHT-L",32.99,38`,
  `"Slim Fit Button-Down Shirt","Crisp slim-fit button-down shirt in premium cotton poplin.","Shirts","Calvin Klein","Formal",false,"Crisp White","#F0F0F0","https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800",true,"XL","CK-BDWHT-XL",32.99,20`,
  `"Slim Fit Button-Down Shirt","Crisp slim-fit button-down shirt in premium cotton poplin.","Shirts","Calvin Klein","Formal",false,"Pale Blue","#A8C5DA","https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800",false,"S","CK-BDBLU-S",32.99,25`,
  `"Slim Fit Button-Down Shirt","Crisp slim-fit button-down shirt in premium cotton poplin.","Shirts","Calvin Klein","Formal",false,"Pale Blue","#A8C5DA","https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800",false,"M","CK-BDBLU-M",32.99,40`,
  `"Slim Fit Button-Down Shirt","Crisp slim-fit button-down shirt in premium cotton poplin.","Shirts","Calvin Klein","Formal",false,"Pale Blue","#A8C5DA","https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800",false,"L","CK-BDBLU-L",32.99,33`,
  `"Slim Fit Button-Down Shirt","Crisp slim-fit button-down shirt in premium cotton poplin.","Shirts","Calvin Klein","Formal",false,"Pale Blue","#A8C5DA","https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800",false,"XL","CK-BDBLU-XL",32.99,18`,

  // 23. Zip-Up Hoodie
  `"Zip-Up Hoodie","Sporty zip-up hoodie with adjustable drawstring hood and ribbed cuffs.","Sweatshirts","Nike","Casual,Gym",true,"Black","#0D0D0D","https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=800",true,"S","NK-ZHBLK-S",39.99,28`,
  `"Zip-Up Hoodie","Sporty zip-up hoodie with adjustable drawstring hood and ribbed cuffs.","Sweatshirts","Nike","Casual,Gym",true,"Black","#0D0D0D","https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=800",true,"M","NK-ZHBLK-M",39.99,42`,
  `"Zip-Up Hoodie","Sporty zip-up hoodie with adjustable drawstring hood and ribbed cuffs.","Sweatshirts","Nike","Casual,Gym",true,"Black","#0D0D0D","https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=800",true,"L","NK-ZHBLK-L",39.99,35`,
  `"Zip-Up Hoodie","Sporty zip-up hoodie with adjustable drawstring hood and ribbed cuffs.","Sweatshirts","Nike","Casual,Gym",true,"Black","#0D0D0D","https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=800",true,"XL","NK-ZHBLK-XL",39.99,22`,
  `"Zip-Up Hoodie","Sporty zip-up hoodie with adjustable drawstring hood and ribbed cuffs.","Sweatshirts","Nike","Casual,Gym",true,"Dark Grey","#555555","https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?w=800",false,"S","NK-ZHDGY-S",39.99,32`,
  `"Zip-Up Hoodie","Sporty zip-up hoodie with adjustable drawstring hood and ribbed cuffs.","Sweatshirts","Nike","Casual,Gym",true,"Dark Grey","#555555","https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?w=800",false,"M","NK-ZHDGY-M",39.99,38`,
  `"Zip-Up Hoodie","Sporty zip-up hoodie with adjustable drawstring hood and ribbed cuffs.","Sweatshirts","Nike","Casual,Gym",true,"Dark Grey","#555555","https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?w=800",false,"L","NK-ZHDGY-L",39.99,25`,
  `"Zip-Up Hoodie","Sporty zip-up hoodie with adjustable drawstring hood and ribbed cuffs.","Sweatshirts","Nike","Casual,Gym",true,"Dark Grey","#555555","https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?w=800",false,"XL","NK-ZHDGY-XL",39.99,15`,

  // 24. Jogger Sweatpants
  `"Jogger Sweatpants","Comfortable fleece-lined joggers with elastic cuffs and drawstring waist.","Pants","Adidas","Gym,Casual",true,"Dark Grey","#444444","https://images.unsplash.com/photo-1556821840-3a63f15732ce?w=800",true,"S","AD-JPDGY-S",34.99,40`,
  `"Jogger Sweatpants","Comfortable fleece-lined joggers with elastic cuffs and drawstring waist.","Pants","Adidas","Gym,Casual",true,"Dark Grey","#444444","https://images.unsplash.com/photo-1556821840-3a63f15732ce?w=800",true,"M","AD-JPDGY-M",34.99,50`,
  `"Jogger Sweatpants","Comfortable fleece-lined joggers with elastic cuffs and drawstring waist.","Pants","Adidas","Gym,Casual",true,"Dark Grey","#444444","https://images.unsplash.com/photo-1556821840-3a63f15732ce?w=800",true,"L","AD-JPDGY-L",34.99,35`,
  `"Jogger Sweatpants","Comfortable fleece-lined joggers with elastic cuffs and drawstring waist.","Pants","Adidas","Gym,Casual",true,"Dark Grey","#444444","https://images.unsplash.com/photo-1556821840-3a63f15732ce?w=800",true,"XL","AD-JPDGY-XL",34.99,18`,

  // 25. Leather Biker Jacket
  `"Leather Biker Jacket","Genuine leather biker jacket with asymmetrical zip and snap lapels.","Jackets","Schott NYC","Casual,Party",true,"Brown","#6B3A2A","https://images.unsplash.com/photo-1520975954732-35dd22299614?w=800",true,"S","SC-LJBRO-S",249.99,10`,
  `"Leather Biker Jacket","Genuine leather biker jacket with asymmetrical zip and snap lapels.","Jackets","Schott NYC","Casual,Party",true,"Brown","#6B3A2A","https://images.unsplash.com/photo-1520975954732-35dd22299614?w=800",true,"M","SC-LJBRO-M",249.99,18`,
  `"Leather Biker Jacket","Genuine leather biker jacket with asymmetrical zip and snap lapels.","Jackets","Schott NYC","Casual,Party",true,"Brown","#6B3A2A","https://images.unsplash.com/photo-1520975954732-35dd22299614?w=800",true,"L","SC-LJBRO-L",249.99,22`,
  `"Leather Biker Jacket","Genuine leather biker jacket with asymmetrical zip and snap lapels.","Jackets","Schott NYC","Casual,Party",true,"Brown","#6B3A2A","https://images.unsplash.com/photo-1520975954732-35dd22299614?w=800",true,"XL","SC-LJBRO-XL",249.99,14`,

  // 26. Chambray Work Shirt
  `"Chambray Work Shirt","Classic chambray work shirt with a relaxed fit and chest pockets.","Shirts","Levi's","Casual",false,"Light Indigo","#6B8DB5","https://images.unsplash.com/photo-1598033129183-c4f50c736e10?w=800",true,"S","LV-CBLUE-S",28.99,35`,
  `"Chambray Work Shirt","Classic chambray work shirt with a relaxed fit and chest pockets.","Shirts","Levi's","Casual",false,"Light Indigo","#6B8DB5","https://images.unsplash.com/photo-1598033129183-c4f50c736e10?w=800",true,"M","LV-CBLUE-M",28.99,40`,
  `"Chambray Work Shirt","Classic chambray work shirt with a relaxed fit and chest pockets.","Shirts","Levi's","Casual",false,"Light Indigo","#6B8DB5","https://images.unsplash.com/photo-1598033129183-c4f50c736e10?w=800",true,"L","LV-CBLUE-L",28.99,30`,
  `"Chambray Work Shirt","Classic chambray work shirt with a relaxed fit and chest pockets.","Shirts","Levi's","Casual",false,"Light Indigo","#6B8DB5","https://images.unsplash.com/photo-1598033129183-c4f50c736e10?w=800",true,"XL","LV-CBLUE-XL",28.99,22`,

  // 27. Canvas High-Top Sneakers
  `"Canvas High-Top Sneakers","Iconic canvas high-top sneakers with rubber toe cap and vulcanized sole.","Shoes","Converse","Casual",true,"White","#F0F0F0","https://images.unsplash.com/photo-1607522370275-f14206abe5d3?w=800",true,"7","CN-HTWHT-7",29.99,45`,
  `"Canvas High-Top Sneakers","Iconic canvas high-top sneakers with rubber toe cap and vulcanized sole.","Shoes","Converse","Casual",true,"White","#F0F0F0","https://images.unsplash.com/photo-1607522370275-f14206abe5d3?w=800",true,"8","CN-HTWHT-8",29.99,50`,
  `"Canvas High-Top Sneakers","Iconic canvas high-top sneakers with rubber toe cap and vulcanized sole.","Shoes","Converse","Casual",true,"White","#F0F0F0","https://images.unsplash.com/photo-1607522370275-f14206abe5d3?w=800",true,"9","CN-HTWHT-9",29.99,38`,
  `"Canvas High-Top Sneakers","Iconic canvas high-top sneakers with rubber toe cap and vulcanized sole.","Shoes","Converse","Casual",true,"White","#F0F0F0","https://images.unsplash.com/photo-1607522370275-f14206abe5d3?w=800",true,"10","CN-HTWHT-10",29.99,28`,

  // 28. Cargo Shorts
  `"Cargo Shorts","Durable cotton cargo shorts with multiple utility pockets.","Shorts","Columbia","Outdoor,Casual",true,"Khaki","#C3A87A","https://images.unsplash.com/photo-1565692154953-5abb1c44ae63?w=800",true,"S","CL-CGKHA-S",32.99,30`,
  `"Cargo Shorts","Durable cotton cargo shorts with multiple utility pockets.","Shorts","Columbia","Outdoor,Casual",true,"Khaki","#C3A87A","https://images.unsplash.com/photo-1565692154953-5abb1c44ae63?w=800",true,"M","CL-CGKHA-M",32.99,42`,
  `"Cargo Shorts","Durable cotton cargo shorts with multiple utility pockets.","Shorts","Columbia","Outdoor,Casual",true,"Khaki","#C3A87A","https://images.unsplash.com/photo-1565692154953-5abb1c44ae63?w=800",true,"L","CL-CGKHA-L",32.99,35`,
  `"Cargo Shorts","Durable cotton cargo shorts with multiple utility pockets.","Shorts","Columbia","Outdoor,Casual",true,"Khaki","#C3A87A","https://images.unsplash.com/photo-1565692154953-5abb1c44ae63?w=800",true,"XL","CL-CGKHA-XL",32.99,20`,

  // 29. Slim Fit Wool Blazer
  `"Slim Fit Wool Blazer","Sharp tailored wool blazer with slim notch lapels and two-button closure.","Jackets","Hugo Boss","Formal",false,"Charcoal","#36454F","https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800",true,"S","HB-BLCHA-S",149.99,15`,
  `"Slim Fit Wool Blazer","Sharp tailored wool blazer with slim notch lapels and two-button closure.","Jackets","Hugo Boss","Formal",false,"Charcoal","#36454F","https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800",true,"M","HB-BLCHA-M",149.99,28`,
  `"Slim Fit Wool Blazer","Sharp tailored wool blazer with slim notch lapels and two-button closure.","Jackets","Hugo Boss","Formal",false,"Charcoal","#36454F","https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800",true,"L","HB-BLCHA-L",149.99,32`,
  `"Slim Fit Wool Blazer","Sharp tailored wool blazer with slim notch lapels and two-button closure.","Jackets","Hugo Boss","Formal",false,"Charcoal","#36454F","https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800",true,"XL","HB-BLCHA-XL",149.99,18`,

  // 30. Performance Tank Top
  `"Performance Tank Top","Breathable moisture-wicking tank top for intense workouts.","T-Shirts","Under Armour","Gym",true,"Black","#0D0D0D","https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800",true,"S","UA-TKBLK-S",14.99,42`,
  `"Performance Tank Top","Breathable moisture-wicking tank top for intense workouts.","T-Shirts","Under Armour","Gym",true,"Black","#0D0D0D","https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800",true,"M","UA-TKBLK-M",14.99,50`,
  `"Performance Tank Top","Breathable moisture-wicking tank top for intense workouts.","T-Shirts","Under Armour","Gym",true,"Black","#0D0D0D","https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800",true,"L","UA-TKBLK-L",14.99,38`,
  `"Performance Tank Top","Breathable moisture-wicking tank top for intense workouts.","T-Shirts","Under Armour","Gym",true,"Black","#0D0D0D","https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800",true,"XL","UA-TKBLK-XL",14.99,25`,

  // 31. Knit Cuffed Beanie
  `"Knit Cuffed Beanie","Warm acrylic knit beanie with ribbed cuff and woven patch.","Accessories","Carhartt","Casual",true,"Black","#0D0D0D","https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?w=800",true,"One Size","CH-BNBLK-OS",14.99,100`,
];

fs.appendFileSync("scripts/products-import.csv", "\r\n" + newRows.join("\r\n") + "\r\n");
console.log(`✅ Appended ${newRows.length} rows to scripts/products-import.csv`);
