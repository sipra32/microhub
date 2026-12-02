import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'node:url';
import { getDb } from './database.js';

export function seedDatabase({ force = false, db: passedDb = null } = {}) {
  const db = passedDb || getDb();

  const existingUsers = db.prepare('SELECT COUNT(*) AS count FROM users').get();
  if (!force && existingUsers.count > 0) {
    return { seeded: false, reason: 'Database already populated' };
  }

  if (force) {
    db.exec('DELETE FROM bookings; DELETE FROM warehouses; DELETE FROM users;');
  }

  const hashAdmin = bcrypt.hashSync('Admin@123', 10);
  const hashOwner = bcrypt.hashSync('Owner@123', 10);
  const hashBiz = bcrypt.hashSync('Biz@123', 10);

  const insertUser = db.prepare(
    `INSERT INTO users (name, email, password_hash, role, phone, company_name, gst_number, city, business_type, is_verified, verification_notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const adminRes = insertUser.run(
    'Priya Deshmukh',
    'admin@microhub.in',
    hashAdmin,
    'admin',
    '+91 98450 11000',
    'MicroHub Platform Operations',
    '29AABCM1234F1Z5',
    'Bengaluru',
    'Platform Operations',
    1,
    'System Administrator'
  );

  const owner1 = insertUser.run(
    'Rajesh Sharma',
    'owner@microhub.in',
    hashOwner,
    'store_owner',
    '+91 98801 45210',
    'Sharma Kirana & Retail Hubs',
    '29AABCS4412K1Z8',
    'Bengaluru',
    'Supermarket & Kirana Backroom',
    1,
    'KYC & physical inspection verified'
  );

  const owner2 = insertUser.run(
    'Meera Nair',
    'meera@microhub.in',
    hashOwner,
    'store_owner',
    '+91 98204 77890',
    'CarePlus Pharma & Cold Depots',
    '27AAACC9810M1Z2',
    'Mumbai',
    'Pharmacy & Cold Room',
    1,
    'Temperature logs & FSSAI/Pharma license verified'
  );

  const owner3 = insertUser.run(
    'Vikram Singh',
    'vikram@microhub.in',
    hashOwner,
    'store_owner',
    '+91 98112 33098',
    'Metro Hardware & Mezzanine',
    '07AAACM5561P1Z4',
    'Delhi NCR',
    'Hardware & Depot',
    0,
    'Awaiting site inspection'
  );

  const biz1 = insertUser.run(
    'Ananya Rao',
    'logistics@microhub.in',
    hashBiz,
    'business',
    '+91 99001 66789',
    'SwiftBasket Quick Commerce Pvt Ltd',
    '29AABCS8821D1Z1',
    'Bengaluru',
    '15-Min Hyperlocal Grocery & Essentials',
    1,
    'Verified Enterprise Logistics Partner'
  );

  const biz2 = insertUser.run(
    'Karan Mehta',
    'dispatch@microhub.in',
    hashBiz,
    'business',
    '+91 98192 54321',
    'UrbanDrop Hyperlocal Logistics',
    '27AABCU4109L1Z9',
    'Mumbai',
    'Same-Day E-Commerce & Pharma Delivery',
    1,
    'Verified 3PL Partner'
  );

  const insertWarehouse = db.prepare(
    `INSERT INTO warehouses (
      owner_id, store_code, name, store_type, description,
      address, locality, city, state, pincode, latitude, longitude,
      total_sqft, available_sqft, total_units, available_units,
      storage_type, price_daily, price_weekly, price_monthly,
      access_hours, amenities, photos, availability_status, verification_status,
      verification_notes, avg_delivery_reduction_pct
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const warehousesData = [
    [
      owner1.lastInsertRowid,
      'MW-BLR-101',
      'Koramangala 4th Block Corner Mart Backroom',
      'Supermarket Backroom',
      'Dedicated ground-floor shelved annex behind a high-footfall corner mart. Two-wheeler rider staging area directly outside shutter for sub-12-minute Koramangala & Ejipura dispatches.',
      'No. 42, 80 Feet Road, 4th Block, Koramangala',
      'Koramangala',
      'Bengaluru',
      'Karnataka',
      '560034',
      12.9352,
      77.6245,
      480,
      360,
      24,
      18,
      'Rack-Shelved',
      650,
      4100,
      15500,
      '06:00 AM - 11:30 PM',
      JSON.stringify(['CCTV', 'Two-Wheeler Staging', 'Power Backup', 'Heavy-Duty Racks', 'Pest Control']),
      JSON.stringify(['/sample-stores/kirana-shelving.svg', '/sample-stores/retail-backroom.svg']),
      'available',
      'verified',
      'Verified by Bengaluru ops team',
      38
    ],
    [
      owner1.lastInsertRowid,
      'MW-BLR-102',
      'Indiranagar 100ft Rd Mezzanine Micro-Hub',
      'Electronics & Appliance Shop',
      'Clean upstairs mezzanine bay above an established appliance showroom on 100 Feet Road. Ideal for D2C electronics accessories, cosmetics, and packaged FMCG inventory.',
      '714, 100 Feet Road, HAL 2nd Stage, Indiranagar',
      'Indiranagar',
      'Bengaluru',
      'Karnataka',
      '560038',
      12.9784,
      77.6408,
      620,
      620,
      30,
      30,
      'Climate-Controlled',
      850,
      5400,
      20500,
      '07:00 AM - 11:00 PM',
      JSON.stringify(['CCTV', '24x7 Security', 'Air Conditioning', 'Biometric Access', 'Fire Extinguisher']),
      JSON.stringify(['/sample-stores/mezzanine-hub.svg', '/sample-stores/urban-rack-bay.svg']),
      'available',
      'verified',
      'Verified by Bengaluru ops team',
      35
    ],
    [
      owner2.lastInsertRowid,
      'MW-BLR-103',
      'HSR Layout CarePlus Cold Room Annex',
      'Pharmacy & Cold Room',
      'Temperature-monitored 2°C to 8°C pharmaceutical and dairy cold room inside a licensed 24/7 pharmacy in HSR Sector 2. Automated DG power backup ensures zero temperature excursions.',
      '27th Main Road, Sector 2, HSR Layout',
      'HSR Layout',
      'Bengaluru',
      'Karnataka',
      '560102',
      12.9121,
      77.6446,
      320,
      220,
      16,
      11,
      'Cold Storage',
      1100,
      7100,
      27500,
      '24/7 Access',
      JSON.stringify(['24/7 Access', 'Digital Temp Logger', 'DG Backup', 'CCTV', 'Insulated Crates']),
      JSON.stringify(['/sample-stores/cold-room-pharma.svg', '/sample-stores/secure-vault-depot.svg']),
      'available',
      'verified',
      'Cold-chain compliant',
      42
    ],
    [
      owner1.lastInsertRowid,
      'MW-BLR-104',
      'Whitefield ITPL Express Kirana Annex',
      'Kirana & Provisions',
      'Wide shutter access facing main road near ITPL tech park. Optimized for morning grocery replenishment, beverage crates, and e-commerce parcel sorting.',
      '18, Whitefield Main Road, Pattandur Agrahara',
      'Whitefield',
      'Bengaluru',
      'Karnataka',
      '560066',
      12.9855,
      77.7366,
      750,
      750,
      36,
      36,
      'Ambient',
      580,
      3700,
      14200,
      '05:30 AM - 10:30 PM',
      JSON.stringify(['Loading Bay', 'Hand Trolley', 'CCTV', 'Pest Control', 'Barcode Printer Desk']),
      JSON.stringify(['/sample-stores/retail-backroom.svg', '/sample-stores/kirana-shelving.svg']),
      'available',
      'verified',
      'Verified ground-floor loading access',
      31
    ],
    [
      owner2.lastInsertRowid,
      'MW-MUM-201',
      'Andheri West Lokhandwala Secure Vault',
      'Electronics & Appliance Shop',
      'Reinforced steel-mesh cage storage behind an electronics retail outlet in Lokhandwala Complex. Tailored for high-value D2C shipments, mobile accessories, and express returns.',
      'Shop 9, Shastri Nagar, Lokhandwala, Andheri West',
      'Andheri West',
      'Mumbai',
      'Maharashtra',
      '400053',
      19.1363,
      72.8277,
      400,
      120,
      20,
      6,
      'Secure Vault',
      1250,
      8200,
      31000,
      '08:00 AM - 11:00 PM',
      JSON.stringify(['24x7 Security', 'CCTV', 'Steel Cage Lock', 'Fire Alarm', 'Insurance Ready']),
      JSON.stringify(['/sample-stores/secure-vault-depot.svg', '/sample-stores/mezzanine-hub.svg']),
      'limited',
      'verified',
      'High-security inspection passed',
      40
    ],
    [
      owner2.lastInsertRowid,
      'MW-MUM-202',
      'Bandra West Pali Hill Cold & Ambient Pod',
      'Pharmacy & Cold Room',
      'Split cold-storage and climate-controlled pharmacy backroom off Hill Road. Fast rider turnaround for Bandra, Khar, and Santacruz hyperlocal deliveries.',
      '34, Hill Road, Bandra West',
      'Bandra West',
      'Mumbai',
      'Maharashtra',
      '400050',
      19.0544,
      72.8305,
      350,
      350,
      18,
      18,
      'Cold Storage',
      1350,
      8800,
      34000,
      '24/7 Access',
      JSON.stringify(['24/7 Access', 'Cold Room 2-8C', 'CCTV', 'Power Backup', 'Rider Wait Zone']),
      JSON.stringify(['/sample-stores/cold-room-pharma.svg', '/sample-stores/kirana-shelving.svg']),
      'available',
      'verified',
      'Verified Bandra hub',
      36
    ],
    [
      owner1.lastInsertRowid,
      'MW-MUM-203',
      'Lower Parel Station Cross-Dock Store',
      'Supermarket Backroom',
      'High-ceiling backroom 300m from Lower Parel Station with steel pallet racks and direct tempo unloading access for South/Central Mumbai.',
      '108, Senapati Bapat Marg, Lower Parel',
      'Lower Parel',
      'Mumbai',
      'Maharashtra',
      '400013',
      18.9977,
      72.8376,
      680,
      500,
      32,
      24,
      'Rack-Shelved',
      980,
      6300,
      24000,
      '06:00 AM - 11:00 PM',
      JSON.stringify(['Loading Bay', 'Heavy-Duty Racks', 'CCTV', 'Pallet Jack', 'Power Backup']),
      JSON.stringify(['/sample-stores/urban-rack-bay.svg', '/sample-stores/retail-backroom.svg']),
      'available',
      'verified',
      'Verified commercial loading bay',
      33
    ],
    [
      owner1.lastInsertRowid,
      'MW-HYD-301',
      'Madhapur Hitech City Express Mart Bay',
      'Kirana & Provisions',
      'Dry, ventilated backroom shelving hub located 400m from Cyber Towers. Supports rapid lunch-rush and evening quick-commerce SKU replenishment.',
      'Plot 22, Image Hospital Road, Madhapur',
      'Madhapur',
      'Hyderabad',
      'Telangana',
      '500081',
      17.4486,
      78.3908,
      540,
      540,
      26,
      26,
      'Ambient',
      520,
      3350,
      12800,
      '06:30 AM - 11:00 PM',
      JSON.stringify(['CCTV', 'Two-Wheeler Staging', 'Pest Control', 'Wi-Fi Desk']),
      JSON.stringify(['/sample-stores/kirana-shelving.svg', '/sample-stores/urban-rack-bay.svg']),
      'available',
      'verified',
      'Verified Hyderabad pilot hub',
      29
    ],
    [
      owner3.lastInsertRowid,
      'MW-DEL-401',
      'Connaught Place Radial Mezzanine Store',
      'Hardware & Depot',
      'Spacious mezzanine floor in Outer Circle with dedicated stairwell hoist and parcel staging corridor for Central Delhi deliveries.',
      'M-45, Outer Circle, Connaught Place',
      'Connaught Place',
      'Delhi NCR',
      'Delhi',
      '110001',
      28.6315,
      77.2167,
      560,
      560,
      28,
      28,
      'Rack-Shelved',
      900,
      5800,
      22500,
      '07:00 AM - 10:00 PM',
      JSON.stringify(['CCTV', 'Heavy-Duty Racks', 'Loading Bay', 'Fire Extinguisher']),
      JSON.stringify(['/sample-stores/mezzanine-hub.svg', '/sample-stores/urban-rack-bay.svg']),
      'available',
      'pending',
      'Pending physical safety & fire audit',
      34
    ],
    [
      owner3.lastInsertRowid,
      'MW-DEL-402',
      'Gurugram DLF Phase 3 Micro-Depot',
      'Hardware & Depot',
      'Ground-floor corner store annex close to CyberHub offering quick access to NH-48 and DLF residential sectors.',
      'U-18/4, DLF Phase 3, Sector 24',
      'DLF Phase 3',
      'Delhi NCR',
      'Haryana',
      '122002',
      28.4935,
      77.0935,
      700,
      700,
      34,
      34,
      'Ambient',
      680,
      4400,
      16800,
      '06:00 AM - 11:00 PM',
      JSON.stringify(['Two-Wheeler Staging', 'CCTV', 'Power Backup', 'Hand Trolley']),
      JSON.stringify(['/sample-stores/retail-backroom.svg', '/sample-stores/kirana-shelving.svg']),
      'available',
      'pending',
      'Pending owner KYC approval',
      30
    ]
  ];

  const warehouseIds = [];
  for (const row of warehousesData) {
    const res = insertWarehouse.run(...row);
    warehouseIds.push(res.lastInsertRowid);
  }

  const insertBooking = db.prepare(
    `INSERT INTO bookings (
      booking_code, warehouse_id, business_id, owner_id,
      pricing_plan, start_date, end_date, duration_days,
      requested_sqft, requested_units, goods_category,
      total_amount, status, payment_status, business_notes, owner_notes,
      dispute_status, dispute_reason, dispute_resolution
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const bookingsData = [
    [
      'BK-2026-1001',
      warehouseIds[0], // Koramangala (480 total, 360 avail -> 120 booked)
      biz1.lastInsertRowid,
      owner1.lastInsertRowid,
      'monthly',
      '2026-11-15',
      '2026-12-14',
      30,
      120,
      6,
      'Quick-Commerce Dry Groceries & Snacks',
      3875,
      'Active',
      'Paid',
      'Morning replenishment drop at 6:30 AM daily.',
      'Bay B1 & B2 assigned near shutter.',
      'None',
      '',
      ''
    ],
    [
      'BK-2026-1002',
      warehouseIds[2], // HSR Cold Room (320 total, 220 avail -> 100 booked)
      biz1.lastInsertRowid,
      owner2.lastInsertRowid,
      'weekly',
      '2026-12-01',
      '2026-12-14',
      14,
      100,
      5,
      'Chilled Dairy, Ice Cream & Fresh Produce',
      4438,
      'Approved',
      'Invoiced',
      'Need continuous 4°C storage for dairy SKUs.',
      'Cold rack C2 reserved; invoice shared.',
      'None',
      '',
      ''
    ],
    [
      'BK-2026-1003',
      warehouseIds[1], // Indiranagar
      biz2.lastInsertRowid,
      owner1.lastInsertRowid,
      'weekly',
      '2026-12-03',
      '2026-12-10',
      8,
      180,
      8,
      'D2C Electronics & Audio Accessories',
      1792,
      'Requested',
      'Pending',
      'Requesting ground + mezzanine access for 8 sealed totes.',
      '',
      'None',
      '',
      ''
    ],
    [
      'BK-2026-1004',
      warehouseIds[4], // Andheri West Vault (400 total, 120 avail -> 280 booked)
      biz2.lastInsertRowid,
      owner2.lastInsertRowid,
      'monthly',
      '2026-11-20',
      '2026-12-19',
      30,
      280,
      14,
      'High-Value Mobile Accessories & Wearables',
      21700,
      'Active',
      'Paid',
      'Biometric handover log required per rider pickup.',
      'Dedicated cage #1 allocated.',
      'None',
      '',
      ''
    ],
    [
      'BK-2026-1005',
      warehouseIds[6], // Lower Parel (680 total, 500 avail -> 180 booked)
      biz2.lastInsertRowid,
      owner1.lastInsertRowid,
      'weekly',
      '2026-12-02',
      '2026-12-15',
      14,
      180,
      8,
      'Apparel & Express E-Commerce Parcels',
      3335,
      'Approved',
      'Invoiced',
      'Tempo drop at 7:00 AM; two-wheeler dispatch throughout day.',
      'Pallet bay 3 ready for unloading.',
      'None',
      '',
      ''
    ],
    [
      'BK-2026-1006',
      warehouseIds[3], // Whitefield
      biz1.lastInsertRowid,
      owner1.lastInsertRowid,
      'daily',
      '2026-11-05',
      '2026-11-11',
      7,
      200,
      10,
      'Festive Hampers & Beverage Crates',
      1083,
      'Completed',
      'Paid',
      'Festive surge overflow storage.',
      'Completed smoothly, zero damage.',
      'None',
      '',
      ''
    ],
    [
      'BK-2026-1007',
      warehouseIds[5], // Bandra West Cold & Ambient
      biz2.lastInsertRowid,
      owner2.lastInsertRowid,
      'weekly',
      '2026-11-18',
      '2026-11-24',
      7,
      100,
      5,
      'Prescription Cold-Chain Kits',
      2514,
      'Completed',
      'Paid',
      'Peak-hour pickup delay noted on Nov 21.',
      'Gate access delayed 20 mins due to municipal roadwork.',
      'Open',
      'Rider pickup delayed 20 minutes during peak evening window on Nov 21; requesting partial SLA credit review.',
      ''
    ]
  ];

  for (const row of bookingsData) {
    insertBooking.run(...row);
  }

  return {
    seeded: true,
    users: 6,
    warehouses: warehousesData.length,
    bookings: bookingsData.length
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = seedDatabase({ force: true });
  console.log('Seed complete:', result);
}
