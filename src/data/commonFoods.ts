// data/commonFoods.ts
// Built-in list of common generic foods, per 100 g (approximate, typical values
// from standard nutrition tables). Open Food Facts is mostly branded packaged
// products, so plain foods like "rice" or "chicken breast" come from here.
// Format: [name, kcal, protein g, carbs g, fat g, typical serving g, extra search words]

type Row = [string, number, number, number, number, number, string?];

const ROWS: Row[] = [
  // ── Grains, bread, pasta ──
  ['White rice, cooked', 130, 2.7, 28, 0.3, 160, 'oriz'],
  ['Brown rice, cooked', 123, 2.7, 26, 1, 160, 'oriz'],
  ['Basmati rice, cooked', 121, 3.5, 25, 0.4, 160, 'oriz'],
  ['Pasta, cooked', 158, 5.8, 31, 0.9, 180, 'spaghetti makarona penne'],
  ['Wholewheat pasta, cooked', 149, 6, 30, 1.7, 180, 'spaghetti makarona'],
  ['Quinoa, cooked', 120, 4.4, 21, 1.9, 150],
  ['Couscous, cooked', 112, 3.8, 23, 0.2, 150],
  ['Oats, dry', 379, 13, 68, 6.5, 40, 'oatmeal porridge tërshërë'],
  ['Porridge (oats with water)', 71, 2.5, 12, 1.5, 250, 'oatmeal'],
  ['White bread', 265, 9, 49, 3.2, 30, 'bukë toast'],
  ['Wholemeal bread', 247, 13, 41, 3.4, 30, 'bukë toast'],
  ['Sourdough bread', 260, 9, 51, 1.6, 50, 'bukë'],
  ['Pita bread', 275, 9, 56, 1.2, 60],
  ['Tortilla wrap', 310, 8, 52, 7.5, 60],
  ['Bagel', 257, 10, 50, 1.6, 95],
  ['Croissant', 406, 8, 46, 21, 60],
  ['Cornflakes', 357, 7.5, 84, 0.4, 30, 'cereal'],
  ['Granola', 471, 10, 64, 20, 45, 'muesli'],
  ['Potato, boiled', 87, 1.9, 20, 0.1, 200, 'patate'],
  ['Potatoes, roasted', 149, 2.5, 21, 6, 180, 'patate'],
  ['French fries', 312, 3.4, 41, 15, 120, 'chips patate të skuqura'],
  ['Sweet potato, baked', 90, 2, 21, 0.2, 180],

  // ── Meat, fish, eggs ──
  ['Chicken breast, cooked', 165, 31, 0, 3.6, 140, 'pulë mish'],
  ['Chicken thigh, cooked', 209, 26, 0, 11, 120, 'pulë'],
  ['Turkey breast, cooked', 135, 30, 0, 1, 120, 'gjel deti'],
  ['Beef steak, cooked', 271, 25, 0, 19, 180, 'biftek viç mish'],
  ['Minced beef, cooked', 250, 26, 0, 15, 120, 'ground beef mince mish i grirë'],
  ['Pork chop, cooked', 231, 26, 0, 14, 150, 'derri'],
  ['Lamb, cooked', 294, 25, 0, 21, 150, 'qengj mish'],
  ['Bacon, fried', 541, 37, 1.4, 42, 20],
  ['Ham', 145, 21, 1.5, 6, 30, 'proshutë'],
  ['Salmon, cooked', 206, 22, 0, 13, 150, 'salmon peshk'],
  ['Tuna, canned in water', 116, 26, 0, 1, 100, 'ton peshk'],
  ['Cod, cooked', 105, 23, 0, 0.9, 150, 'peshk'],
  ['Sea bass, cooked', 124, 24, 0, 2.6, 150, 'levrek peshk'],
  ['Shrimp, cooked', 99, 24, 0.2, 0.3, 100, 'prawns karkaleca'],
  ['Egg, boiled', 155, 13, 1.1, 11, 50, 'vezë'],
  ['Egg, fried', 196, 14, 0.8, 15, 46, 'vezë'],
  ['Scrambled eggs', 149, 10, 1.6, 11, 120, 'vezë'],
  ['Omelette', 154, 11, 0.6, 12, 120, 'omletë vezë'],

  // ── Dairy ──
  ['Milk, whole', 61, 3.2, 4.8, 3.3, 250, 'qumësht'],
  ['Milk, semi-skimmed', 46, 3.4, 4.8, 1.7, 250, 'qumësht'],
  ['Greek yogurt, plain', 97, 9, 3.6, 5, 170, 'kos'],
  ['Greek yogurt, 0% fat', 59, 10, 3.6, 0.4, 170, 'kos'],
  ['Yogurt, plain', 61, 3.5, 4.7, 3.3, 150, 'kos'],
  ['Cheddar cheese', 403, 25, 1.3, 33, 30, 'djathë'],
  ['Feta cheese', 264, 14, 4, 21, 30, 'djathë i bardhë'],
  ['Mozzarella', 280, 28, 3, 17, 30, 'djathë'],
  ['Parmesan', 431, 38, 4, 29, 10, 'djathë'],
  ['Cottage cheese', 98, 11, 3.4, 4.3, 100, 'gjizë'],
  ['Butter', 717, 0.9, 0.1, 81, 10, 'gjalpë'],
  ['Cream cheese', 342, 6, 4, 34, 30],

  // ── Vegetables ──
  ['Broccoli, cooked', 35, 2.4, 7, 0.4, 100, 'brokoli'],
  ['Spinach, raw', 23, 2.9, 3.6, 0.4, 50, 'spinaq'],
  ['Mixed salad leaves', 17, 1.4, 3, 0.2, 80, 'sallatë lettuce'],
  ['Tomato', 18, 0.9, 3.9, 0.2, 120, 'domate'],
  ['Cucumber', 15, 0.7, 3.6, 0.1, 100, 'kastravec'],
  ['Carrot', 41, 0.9, 10, 0.2, 80, 'karotë'],
  ['Bell pepper', 31, 1, 6, 0.3, 120, 'speca'],
  ['Onion', 40, 1.1, 9, 0.1, 80, 'qepë'],
  ['Mushrooms, cooked', 28, 2.2, 5, 0.5, 80, 'kërpudha'],
  ['Zucchini, cooked', 17, 1.2, 3.1, 0.3, 120, 'courgette kungulleshë'],
  ['Green beans, cooked', 35, 1.9, 7.9, 0.1, 100, 'fasule jeshile'],
  ['Peas, cooked', 84, 5.4, 16, 0.2, 80, 'bizele'],
  ['Corn, sweet', 96, 3.4, 21, 1.5, 80, 'misër'],
  ['Avocado', 160, 2, 8.5, 15, 70],
  ['Aubergine, cooked', 35, 0.8, 8.7, 0.2, 100, 'eggplant patëllxhan'],

  // ── Fruit ──
  ['Apple', 52, 0.3, 14, 0.2, 180, 'mollë'],
  ['Banana', 89, 1.1, 23, 0.3, 120, 'banane'],
  ['Orange', 47, 0.9, 12, 0.1, 150, 'portokall'],
  ['Strawberries', 32, 0.7, 7.7, 0.3, 150, 'luleshtrydhe'],
  ['Blueberries', 57, 0.7, 14, 0.3, 80, 'boronica'],
  ['Grapes', 69, 0.7, 18, 0.2, 100, 'rrush'],
  ['Watermelon', 30, 0.6, 7.6, 0.2, 280, 'shalqi'],
  ['Pear', 57, 0.4, 15, 0.1, 170, 'dardhë'],
  ['Peach', 39, 0.9, 10, 0.3, 150, 'pjeshkë'],
  ['Kiwi', 61, 1.1, 15, 0.5, 75],
  ['Mango', 60, 0.8, 15, 0.4, 150],
  ['Figs, fresh', 74, 0.8, 19, 0.3, 50, 'fiq'],
  ['Dates, dried', 282, 2.5, 75, 0.4, 25, 'hurma'],

  // ── Legumes, nuts ──
  ['Lentils, cooked', 116, 9, 20, 0.4, 150, 'thjerrëza'],
  ['Chickpeas, cooked', 164, 8.9, 27, 2.6, 150, 'qiqra'],
  ['Kidney beans, cooked', 127, 8.7, 23, 0.5, 150, 'fasule'],
  ['Hummus', 166, 7.9, 14, 9.6, 50, 'humus'],
  ['Tofu', 76, 8, 1.9, 4.8, 100],
  ['Almonds', 579, 21, 22, 50, 30, 'bajame'],
  ['Walnuts', 654, 15, 14, 65, 30, 'arra'],
  ['Peanuts', 567, 26, 16, 49, 30, 'kikirikë'],
  ['Peanut butter', 588, 25, 20, 50, 16],
  ['Cashews', 553, 18, 30, 44, 30, 'shqeme'],

  // ── Oils, sauces, extras ──
  ['Olive oil', 884, 0, 0, 100, 10, 'vaj ulliri'],
  ['Mayonnaise', 680, 1, 0.6, 75, 15, 'majonezë'],
  ['Ketchup', 112, 1.3, 26, 0.2, 15],
  ['Honey', 304, 0.3, 82, 0, 15, 'mjaltë'],
  ['Sugar', 387, 0, 100, 0, 5, 'sheqer'],
  ['Jam', 278, 0.4, 69, 0.1, 15, 'reçel marmelatë'],
  ['Pesto', 418, 5, 6, 42, 20],
  ['Tomato pasta sauce', 50, 1.6, 8, 1.5, 125, 'salcë domate'],
  ['Olives', 115, 0.8, 6, 11, 30, 'ullinj'],

  // ── Meals, fast food, sweets ──
  ['Pizza, margherita', 266, 11, 33, 10, 110, 'pica'],
  ['Burger with bun', 254, 13, 24, 12, 220, 'hamburger'],
  ['Cheeseburger', 263, 14, 23, 13, 230],
  ['Chicken nuggets', 296, 15, 17, 18, 100],
  ['Kebab / doner in wrap', 215, 12, 20, 10, 350, 'sufllaqe gyro shawarma'],
  ['Spaghetti bolognese', 132, 7, 15, 4.5, 350],
  ['Lasagne', 135, 8, 11, 6.5, 300],
  ['Caesar salad', 127, 7, 5, 9, 250],
  ['Sushi (mixed)', 145, 6, 26, 2, 200],
  ['Fried rice', 163, 4, 26, 5, 250],
  ['Chicken curry', 140, 12, 6, 8, 300],
  ['Byrek (spinach / cheese)', 300, 8, 28, 17, 180, 'burek börek pite'],
  ['Tavë kosi', 160, 11, 6, 10, 300, 'tave kosi'],
  ['Fërgesë', 190, 9, 8, 14, 250, 'fergese'],
  ['Qofte (meatballs)', 250, 17, 6, 18, 120, 'qofte meatballs'],
  ['Bakllava', 428, 6, 50, 23, 60, 'baklava'],
  ['Dark chocolate 70%', 598, 7.8, 46, 43, 25, 'çokollatë'],
  ['Milk chocolate', 535, 7.7, 59, 30, 25, 'çokollatë'],
  ['Ice cream, vanilla', 207, 3.5, 24, 11, 70, 'akullore'],
  ['Chocolate chip cookie', 488, 5, 64, 24, 15, 'biskotë'],
  ['Cake, sponge', 297, 5, 45, 11, 60, 'tortë kek'],
  ['Crisps / potato chips', 536, 7, 53, 34, 30],
  ['Popcorn, salted', 375, 9, 74, 4.3, 25],

  // ── Drinks ──
  ['Coffee, black', 2, 0.3, 0, 0, 240, 'kafe espresso'],
  ['Cappuccino', 50, 2.8, 4.5, 2.3, 240, 'kafe'],
  ['Latte', 56, 3.3, 5, 2.6, 300, 'kafe'],
  ['Orange juice', 45, 0.7, 10, 0.2, 250, 'lëng portokalli'],
  ['Cola', 42, 0, 10.6, 0, 330, 'coca cola soda'],
  ['Beer', 43, 0.5, 3.6, 0, 500, 'birrë'],
  ['Red wine', 85, 0.1, 2.6, 0, 150, 'verë'],
];

export interface CommonFood {
  id: string;
  name: string;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  servingG: number;
  keywords: string;
}

export const COMMON_FOODS: CommonFood[] = ROWS.map(([name, kcal, p, c, f, serving, extra], i) => ({
  id: `common_${i}`,
  name,
  kcalPer100g: kcal,
  proteinPer100g: p,
  carbsPer100g: c,
  fatPer100g: f,
  servingG: serving,
  keywords: `${name} ${extra ?? ''}`.toLowerCase(),
}));
