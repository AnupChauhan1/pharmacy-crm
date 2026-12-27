import { PrismaClient, RoleName, LeadSource, LeadStage, CampaignPlatform, TrainingStatus, NotificationType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const hash = (p: string) => bcrypt.hash(p, 10);

  // ---------- Users ----------
  const owner = await prisma.user.upsert({
    where: { email: "owner@pharmacy.com" },
    update: {},
    create: { name: "Aarav Sharma", email: "owner@pharmacy.com", passwordHash: await hash("Owner@123"), role: RoleName.OWNER, phone: "+91 98765 43210" },
  });
  const manager = await prisma.user.upsert({
    where: { email: "manager@pharmacy.com" },
    update: {},
    create: { name: "Priya Verma", email: "manager@pharmacy.com", passwordHash: await hash("Manager@123"), role: RoleName.MANAGER, phone: "+91 98765 43211" },
  });
  const employee = await prisma.user.upsert({
    where: { email: "employee@pharmacy.com" },
    update: {},
    create: { name: "Rohan Mehta", email: "employee@pharmacy.com", passwordHash: await hash("Employee@123"), role: RoleName.EMPLOYEE, phone: "+91 98765 43212" },
  });
  const employee2 = await prisma.user.upsert({
    where: { email: "employee2@pharmacy.com" },
    update: {},
    create: { name: "Sneha Iyer", email: "employee2@pharmacy.com", passwordHash: await hash("Employee@123"), role: RoleName.EMPLOYEE, phone: "+91 98765 43213" },
  });
  const employees = [employee, employee2];

  // ---------- Brands ----------
  const brandNames = [
    ["Cipla", "Cipla Ltd", "Ramesh Nair", "+91 22 4890 0000", "ramesh.nair@cipla.com", "https://www.cipla.com"],
    ["Sun Pharma", "Sun Pharmaceutical Industries", "Kiran Shah", "+91 265 277 0000", "kiran.shah@sunpharma.com", "https://sunpharma.com"],
    ["Dr. Reddy's", "Dr. Reddy's Laboratories", "Meena Rao", "+91 40 6654 3200", "meena.rao@drreddys.com", "https://www.drreddys.com"],
    ["Aurobindo Pharma", "Aurobindo Pharma Ltd", "Vikram Reddy", "+91 40 6626 3300", "vikram@aurobindo.com", "https://www.aurobindo.com"],
    ["Abbott India", "Abbott India Ltd", "Sunita Das", "+91 22 6799 8000", "sunita.das@abbott.in", "https://www.abbott.in"],
    ["Mankind Pharma", "Mankind Pharma Ltd", "Arjun Malhotra", "+91 120 427 2000", "arjun@mankindpharma.com", "https://www.mankindpharma.com"],
  ] as const;

  const brands = [];
  for (const [name, manufacturer, contactName, contactPhone, contactEmail, website] of brandNames) {
    brands.push(await prisma.brand.upsert({
      where: { id: `brand-${name.toLowerCase().replace(/[^a-z]/g, "")}` },
      update: {},
      create: { id: `brand-${name.toLowerCase().replace(/[^a-z]/g, "")}`, name, manufacturer, contactName, contactPhone, contactEmail, website },
    }));
  }

  // ---------- Products ----------
  const productSeeds = [
    ["Dolo 650", "Paracetamol 650mg", "Fever, headache, body pain", "1 tablet every 4-6 hours, max 4/day", "Nausea, rash (rare)", 32, 0],
    ["Azithral 500", "Azithromycin 500mg", "Bacterial infections (respiratory, skin)", "1 tablet once daily for 3 days", "Diarrhoea, abdominal pain", 118, 1],
    ["Benadryl Cough Syrup", "Diphenhydramine + Ammonium chloride", "Dry & wet cough, throat irritation", "2 tsp every 4 hours", "Drowsiness, dry mouth", 165, 2],
    ["Augmentin 625 Duo", "Amoxicillin 500mg + Clavulanic acid 125mg", "Broad-spectrum bacterial infections", "1 tablet twice daily after food", "Diarrhoea, candidiasis", 204, 3],
    ["Vitamin D3 60K", "Cholecalciferol 60000 IU", "Vitamin D deficiency, bone health", "1 sachet once weekly", "Hypercalcemia (rare)", 145, 0],
    ["Electral ORS", "ORS powder", "Dehydration, diarrhoea, heat exhaustion", "1 sachet in 200ml water, as needed", "None significant", 22, 1],
    ["Cetzine 10", "Cetirizine 10mg", "Allergic rhinitis, urticaria, itching", "1 tablet once daily at night", "Drowsiness", 18, 4],
    ["Pan 40", "Pantoprazole 40mg", "Acidity, GERD, ulcers", "1 tablet before breakfast", "Headache, diarrhoea", 145, 3],
    ["Betadine Ointment", "Povidone Iodine 5%", "Minor cuts, wounds, burns", "Apply thin layer 2-3 times daily", "Local irritation", 88, 5],
    ["Shelcal 500", "Calcium + Vitamin D3", "Calcium supplementation, osteoporosis", "1 tablet daily with food", "Constipation", 210, 2],
    ["Omez D", "Omeprazole + Domperidone", "Acidity with nausea/vomiting", "1 capsule before breakfast", "Headache, flatulence", 132, 1],
    ["Flexon MR", "Etoricoxib + Thiocolchicoside", "Muscle pain, back pain, sprains", "1 tablet twice daily after food", "Stomach upset, dizziness", 165, 0],
    ["Montek LC", "Montelukast + Levocetirizine", "Allergic asthma, seasonal allergies", "1 tablet at night", "Headache, dry mouth", 135, 4],
    ["Wysolone 10", "Prednisolone 10mg", "Severe allergies, inflammation (Rx)", "As prescribed by doctor", "Weight gain, mood changes", 32, 5],
    ["Metformin 500", "Metformin Hydrochloride", "Type 2 diabetes management", "1 tablet twice daily with meals", "Nausea, metallic taste", 28, 3],
  ] as const;

  const products = [];
  for (const [name, composition, uses, dosage, sideEffects, price, brandIdx] of productSeeds) {
    products.push(await prisma.product.upsert({
      where: { id: `prod-${name.toLowerCase().replace(/[^a-z0-9]/g, "")}` },
      update: {},
      create: {
        id: `prod-${name.toLowerCase().replace(/[^a-z0-9]/g, "")}`,
        name, composition, uses, dosage, sideEffects, price,
        brandId: brands[brandIdx].id,
      },
    }));
  }

  // ---------- Inventory batches ----------
  const batchData = [
    // [productIdx, batchNo, qty, mrp, cost, expiryOffsetDays, reorderLevel]
    [0, "B2401", 240, 35, 22, 400, 50],
    [0, "B2312", 60, 35, 22, 45, 50],      // expiring soon
    [1, "AZ882", 90, 125, 85, 500, 30],
    [1, "AZ771", 15, 125, 85, 700, 30],    // low stock
    [2, "BC110", 140, 170, 110, 380, 40],
    [2, "BC098", 30, 170, 110, 60, 40],    // expiring soon
    [3, "AG550", 75, 210, 150, 600, 25],
    [4, "VD900", 200, 150, 95, 800, 60],
    [5, "ORS21", 500, 24, 14, 900, 100],
    [6, "CT330", 180, 20, 11, 700, 50],
    [7, "PN770", 110, 150, 98, 650, 40],
    [8, "BT445", 90, 92, 55, 850, 30],
    [9, "SC610", 70, 215, 140, 750, 25],
    [10, "OM220", 85, 138, 88, 620, 30],
    [11, "FX120", 55, 170, 115, 480, 20],
    [12, "MC410", 95, 140, 90, 550, 35],
    [13, "WY050", 25, 34, 20, 300, 15],
    [14, "MF300", 60, 30, 12, 900, 40],
  ] as const;

  for (const [pIdx, batchNo, qty, mrp, cost, expDays, reorder] of batchData) {
    const expiry = new Date();
    expiry.setDate(expiry.getDate() + expDays);
    await prisma.inventoryBatch.create({
      data: {
        productId: products[pIdx].id,
        batchNo,
        expiryDate: expiry,
        quantity: qty,
        mrp,
        cost,
        reorderLevel: reorder,
      },
    });
  }

  // ---------- Leads across all sources & stages ----------
  const leadSeeds = [
    // name, phone, email, source, stage, requirement, quote, assigneeIdx(-1 none)
    ["Rajesh Kumar", "+91 98110 22334", "rajesh.k@gmail.com", LeadSource.FACEBOOK, LeadStage.NEW, "Looking for PCD/third-party manufacturing", 0, 0],
    ["Anita Desai", "+91 98220 44556", "anita.desai@yahoo.in", LeadSource.INSTAGRAM, LeadStage.NEW, "Wholesale medicine supply for chemist shop", 0, -1],
    ["Mohammed Faiz", "+91 90040 66778", "faiz.m@gmail.com", LeadSource.GOOGLE_ADS, LeadStage.ASSIGNED, "Franchise/stockist opportunity", 0, 1],
    ["Sneha Patil", "+91 98600 88990", "sneha.p@outlook.com", LeadSource.WEBSITE, LeadStage.ASSIGNED, "Bulk order of general medicines", 0, 0],
    ["Vikram Singh", "+91 98765 11223", "vikram.s@gmail.com", LeadSource.FACEBOOK, LeadStage.CONTACTED, "Interested in tie-ups with local doctors", 0, 0],
    ["Farah Khan", "+91 98111 33445", "farah.k@gmail.com", LeadSource.MANUAL, LeadStage.CONTACTED, "Asked for product catalogue & rates", 0, 1],
    ["Arjun Nair", "+91 98470 55667", "arjun.nair@gmail.com", LeadSource.GOOGLE_ADS, LeadStage.FOLLOW_UP, "Follow up on franchise terms", 0, 1],
    ["Kavita Reddy", "+91 99481 77889", "kavita.r@gmail.com", LeadSource.WEBSITE, LeadStage.FOLLOW_UP, "Needs GST invoice details", 0, 0],
    ["Imran Sheikh", "+91 98200 99001", "imran.s@gmail.com", LeadSource.INSTAGRAM, LeadStage.NEGOTIATION, "Negotiating on bulk discount for 500 strips", 45000, 0],
    ["Pooja Agarwal", "+91 98100 11212", "pooja.a@gmail.com", LeadSource.FACEBOOK, LeadStage.NEGOTIATION, "Quote for monthly supply contract", 78000, 1],
    ["Rahul Verma", "+91 97110 33445", "rahul.v@gmail.com", LeadSource.MANUAL, LeadStage.CONVERTED, "Converted - monthly supply agreement", 120000, 1],
    ["Divya Menon", "+91 98460 55667", "divya.m@gmail.com", LeadSource.GOOGLE_ADS, LeadStage.CONVERTED, "Converted - became regular customer", 95000, 0],
    ["Suresh Yadav", "+91 94120 77889", "suresh.y@gmail.com", LeadSource.WEBSITE, LeadStage.NEW, "Enquiry about generic medicines", 0, -1],
    ["Neha Gupta", "+91 98110 99001", "neha.g@gmail.com", LeadSource.INSTAGRAM, LeadStage.NEW, "Question about franchise fees", 0, -1],
    ["Amitabh Tiwari", "+91 99350 11223", "amit.t@gmail.com", LeadSource.GOOGLE_ADS, LeadStage.ASSIGNED, "Distributor tie-up enquiry", 0, 0],
    // Historical leads spread across the last ~30 days for realistic trend charts
    ["Manoj Bhatt", "+91 98250 33445", "manoj.b@gmail.com", LeadSource.FACEBOOK, LeadStage.CONVERTED, "Regular monthly supply", 88000, 0],
    ["Lakshmi Nair", "+91 98470 66778", "lakshmi.n@gmail.com", LeadSource.WEBSITE, LeadStage.NEGOTIATION, "Quote for clinic supply", 52000, 1],
    ["Deepak Joshi", "+91 90040 88990", "deepak.j@gmail.com", LeadSource.GOOGLE_ADS, LeadStage.FOLLOW_UP, "Follow-up on stockist rates", 0, 0],
    ["Ayesha Khan", "+91 98111 22334", "ayesha.k@gmail.com", LeadSource.INSTAGRAM, LeadStage.CONTACTED, "Asked about franchise", 0, 1],
    ["Ramesh Iyer", "+91 98460 44556", "ramesh.i@gmail.com", LeadSource.MANUAL, LeadStage.CONVERTED, "Converted - weekly orders", 64000, 1],
    ["Sunita Devi", "+91 94120 66778", "sunita.d@gmail.com", LeadSource.WEBSITE, LeadStage.NEW, "Enquiry for generic substitutes", 0, -1],
    ["Vivek Anand", "+91 98100 88990", "vivek.a@gmail.com", LeadSource.FACEBOOK, LeadStage.ASSIGNED, "Pharmacy chain partnership", 0, 0],
    ["Geeta Sharma", "+91 98220 11112", "geeta.s@gmail.com", LeadSource.GOOGLE_ADS, LeadStage.CONTACTED, "Interested in bulk pricing", 0, 1],
    ["Nitin Rao", "+91 90040 33334", "nitin.r@gmail.com", LeadSource.INSTAGRAM, LeadStage.NEW, "Asked for catalogue", 0, -1],
    ["Pallavi Singh", "+91 98765 55556", "pallavi.s@gmail.com", LeadSource.MANUAL, LeadStage.FOLLOW_UP, "Negotiating payment terms", 0, 0],
    ["Harish Kumar", "+91 98110 77778", "harish.k@gmail.com", LeadSource.WEBSITE, LeadStage.CONVERTED, "Converted - hospital supply", 150000, 1],
    ["Shilpa Joshi", "+91 98200 99990", "shilpa.j@gmail.com", LeadSource.FACEBOOK, LeadStage.NEGOTIATION, "Finalizing annual contract", 210000, 0],
  ] as const;

  // Deterministic spread of creation dates across the last ~29 days (index-aligned)
  const leadAgeDays = [28, 27, 25, 24, 22, 21, 19, 18, 16, 15, 13, 12, 10, 9, 7, 6, 5, 4, 3, 2, 1, 26, 20, 17, 11, 8, 23, 14, 29, 19, 10, 5, 27, 16, 3, 1, 25, 12, 6, 2, 28, 15, 9, 4, 21, 13, 7, 30, 18, 11, 5, 1, 26, 8, 2];

  const leads = [];
  for (let i = 0; i < leadSeeds.length; i++) {
    const [name, phone, email, source, stage, requirement, quote, assigneeIdx] = leadSeeds[i];
    const createdAt = new Date(Date.now() - (leadAgeDays[i % leadAgeDays.length] ?? i) * 864e5 - (i % 8) * 36e5);
    const lead = await prisma.lead.create({
      data: {
        name, phone, email, source, stage, requirement,
        quoteAmount: quote > 0 ? quote : null,
        assignedToId: assigneeIdx >= 0 ? employees[assigneeIdx].id : null,
        sourceRef: `${source.toLowerCase()}-${Math.floor(Math.random() * 9000 + 1000)}`,
        createdAt,
      },
    });
    leads.push(lead);
    await prisma.activityLog.create({
      data: { userId: assigneeIdx >= 0 ? employees[assigneeIdx].id : null, action: "LEAD_CREATED", entity: "Lead", entityId: lead.id, detail: `${name} via ${source}` },
    });
  }

  // ---------- Bulk historical leads: realistic daily volume (3-18/day, weekday/weekend rhythm) ----------
  const FIRST = ["Aarav", "Vivaan", "Aditya", "Arjun", "Sai", "Reyansh", "Krishna", "Ishaan", "Rohan", "Kabir", "Neel", "Om", "Vihaan", "Yash", "Atharv", "Dhruv", "Karan", "Dev", "Rudra", "Ayaan"];
  const LAST = ["Sharma", "Verma", "Patil", "Desai", "Iyer", "Nair", "Reddy", "Mehta", "Joshi", "Kulkarni", "Chauhan", "Singh", "Khan", "Ali", "Das", "Banerjee", "Mukherjee", "Pillai", "Menon", "Rao"];
  const REQS = ["Bulk medicine supply", "Franchise/stockist enquiry", "Pharmacy chain tie-up", "Generic substitutes pricing", "Hospital supply contract", "E-commerce fulfilment", "Doctor tie-up programme", "GST invoice & credit terms", "Seasonal wellness stock", "Cold-chain products supply"];
  const SOURCES_W: [LeadSource, number][] = [[LeadSource.GOOGLE_ADS, 0.24], [LeadSource.WEBSITE, 0.22], [LeadSource.FACEBOOK, 0.22], [LeadSource.INSTAGRAM, 0.17], [LeadSource.MANUAL, 0.15]];
  const STAGES_W: [LeadStage, number][] = [[LeadStage.NEW, 0.18], [LeadStage.ASSIGNED, 0.2], [LeadStage.CONTACTED, 0.2], [LeadStage.FOLLOW_UP, 0.17], [LeadStage.NEGOTIATION, 0.13], [LeadStage.CONVERTED, 0.12]];
  const pickW = <T,>(pairs: [T, number][], r: number): T => {
    let acc = 0;
    for (const [v, w] of pairs) { acc += w; if (r <= acc) return v; }
    return pairs[pairs.length - 1][0];
  };
  // deterministic PRNG so reseeds are stable
  let seedNum = 42;
  const rnd = () => { seedNum = (seedNum * 1103515245 + 12345) % 2147483648; return seedNum / 2147483648; };

  let phoneSeq = 9000000000;
  let bulkIdx = 0;
  for (let daysAgo = 29; daysAgo >= 0; daysAgo--) {
    const d = new Date(Date.now() - daysAgo * 864e5);
    const dow = d.getDay();
    const isWeekend = dow === 0 || dow === 6;
    // natural daily volume: 3-8 on weekends, 6-18 weekdays
    const count = isWeekend
      ? Math.min(8, Math.max(3, Math.round(4 + rnd() * 4)))
      : Math.min(18, Math.max(6, Math.round(7 + rnd() * 9)));
    // conversions today: 0-2 weekdays, 0-1 weekends
    const convToday = isWeekend ? Math.floor(rnd() * 2) : Math.floor(rnd() * 3);
    let convertedToday = 0;

    for (let j = 0; j < count; j++) {
      const name = `${FIRST[Math.floor(rnd() * FIRST.length)]} ${LAST[Math.floor(rnd() * LAST.length)]}`;
      const phone = `+91 ${phoneSeq++ % 10000000000}`.slice(0, 13);
      const source = pickW(SOURCES_W, rnd());
      let stage = pickW(STAGES_W, rnd());
      if (stage === LeadStage.CONVERTED && convertedToday >= convToday) {
        stage = LeadStage.NEGOTIATION; // cap daily conversions
      }
      if (stage === LeadStage.CONVERTED) convertedToday++;
      const createdAt = new Date(d);
      createdAt.setHours(9 + Math.floor(rnd() * 10), Math.floor(rnd() * 60), 0, 0);
      const assigneeIdx = rnd() < 0.82 ? Math.floor(rnd() * employees.length) : -1;
      await prisma.lead.create({
        data: {
          name, phone, email: `${name.toLowerCase().replace(/[^a-z]/g, "")}@gmail.com`,
          source, stage,
          requirement: rnd() < 0.7 ? REQS[Math.floor(rnd() * REQS.length)] : null,
          quoteAmount: (stage === LeadStage.NEGOTIATION || stage === LeadStage.CONVERTED) && rnd() < 0.6 ? Math.round((20000 + rnd() * 180000) / 1000) * 1000 : null,
          assignedToId: assigneeIdx >= 0 ? employees[assigneeIdx].id : null,
          sourceRef: `${source.toLowerCase()}-${bulkIdx++}`,
          createdAt,
        },
      });
    }
  }

  // Follow-ups
  const followUpData = [
    [3, "Call back about bulk order pricing", 2, 0],
    [4, "Share product catalogue on WhatsApp", 1, 0],
    [5, "Discuss franchise terms", 3, 1],
    [6, "Send GST invoice & contract draft", 1, 1],
    [7, "Confirm monthly supply schedule", 2, 0],
    [8, "Follow up on quote negotiation", 1, 0],
    [9, "Send revised quote with discount", 2, 1],
    [14, "Intro call with distributor", 3, 0],
  ] as const;
  for (const [leadIdx, title, daysAhead, assigneeIdx] of followUpData) {
    const due = new Date();
    due.setDate(due.getDate() + daysAhead);
    await prisma.followUp.create({
      data: { leadId: leads[leadIdx].id, title, dueAt: due, assigneeId: employees[assigneeIdx].id },
    });
  }

  // Lead notes
  await prisma.leadNote.createMany({
    data: [
      { leadId: leads[4].id, authorId: employee.id, type: "CALL", content: "Called - interested in doctor tie-ups. Asked for rate card." },
      { leadId: leads[8].id, authorId: employee2.id, type: "WHATSAPP", content: "Shared catalogue; wants 15% bulk discount on 500 strips." },
      { leadId: leads[10].id, authorId: manager.id, type: "NOTE", content: "Converted after successful trial order. Monthly contract signed." },
      { leadId: leads[11].id, authorId: employee.id, type: "EMAIL", content: "Onboarded as regular customer. First order delivered." },
    ],
  });

  // ---------- Customers from converted leads ----------
  const custSeeds = [
    ["Rahul Verma", "+91 97110 33445", "rahul.v@gmail.com", "Andheri West, Mumbai", employee2.id],
    ["Divya Menon", "+91 98460 55667", "divya.m@gmail.com", "Kochi, Kerala", employee.id],
    ["Sanjay Joshi", "+91 98200 44556", "sanjay.j@gmail.com", "Pune, Maharashtra", manager.id],
    ["Meera Pillai", "+91 98470 88990", "meera.p@gmail.com", "Chennai, Tamil Nadu", employee2.id],
  ] as const;
  const customers = [];
  for (const [name, phone, email, address, ownerId] of custSeeds) {
    customers.push(await prisma.customer.create({
      data: { name, phone, email, address, source: "LEAD_CONVERSION", ownerId },
    }));
  }
  // Link converted leads to customers
  await prisma.lead.update({ where: { id: leads[10].id }, data: { customerId: customers[0].id } });
  await prisma.lead.update({ where: { id: leads[11].id }, data: { customerId: customers[1].id } });

  // Orders — dense daily spread with a gently climbing revenue curve (1-3 orders/day, ~30d)
  for (let daysAgo = 29; daysAgo >= 0; daysAgo--) {
    const d = new Date(Date.now() - daysAgo * 864e5);
    const ordersToday = 1 + Math.floor(rnd() * 2.4); // 1-3
    for (let j = 0; j < ordersToday; j++) {
      const custIdx = Math.floor(rnd() * customers.length);
      const createdAt = new Date(d);
      createdAt.setHours(10 + Math.floor(rnd() * 9), Math.floor(rnd() * 60), 0, 0);
      // revenue climbs gently from ~₹22k to ~₹58k per order with noise
      const trend = 22000 + ((29 - daysAgo) / 29) * 36000;
      const total = Math.round((trend + rnd() * 14000) / 500) * 500;
      await prisma.order.create({
        data: {
          customerId: customers[custIdx].id,
          total,
          createdAt,
          items: {
            create: [
              { productId: products[Math.floor(rnd() * products.length)].id, quantity: 8 + Math.floor(rnd() * 25), price: products[Math.floor(rnd() * products.length)].price },
              { productId: products[Math.floor(rnd() * products.length)].id, quantity: 5 + Math.floor(rnd() * 18), price: products[Math.floor(rnd() * products.length)].price },
            ],
          },
        },
      });
    }
  }

  // ---------- Campaigns ----------
  await prisma.campaign.createMany({
    data: [
      { name: "Diwali Wellness Sale - Facebook", platform: CampaignPlatform.FACEBOOK, budget: 25000, spend: 18200, leads: 145, conversions: 12, status: "ACTIVE", startDate: new Date(Date.now() - 20 * 864e5) },
      { name: "Monsoon Care Instagram", platform: CampaignPlatform.INSTAGRAM, budget: 15000, spend: 12100, leads: 98, conversions: 8, status: "ACTIVE", startDate: new Date(Date.now() - 10 * 864e5) },
      { name: "Generic Medicine Search Ads", platform: CampaignPlatform.GOOGLE_ADS, budget: 40000, spend: 36500, leads: 210, conversions: 18, status: "ACTIVE", startDate: new Date(Date.now() - 30 * 864e5) },
      { name: "Website Enquiry Form Push", platform: CampaignPlatform.WEBSITE, budget: 5000, spend: 3200, leads: 64, conversions: 5, status: "ACTIVE", startDate: new Date(Date.now() - 15 * 864e5) },
      { name: "Back-to-School Health Campaign", platform: CampaignPlatform.FACEBOOK, budget: 12000, spend: 12000, leads: 76, conversions: 4, status: "PAUSED", startDate: new Date(Date.now() - 60 * 864e5), endDate: new Date(Date.now() - 5 * 864e5) },
    ],
  });

  // ---------- Content posts ----------
  await prisma.contentPost.createMany({
    data: [
      { title: "5 Monsoon Medicines Every Family Should Keep", type: "BLOG", platform: "Website", body: "With monsoon comes dengue, malaria and waterborne diseases. Stock up on ORS, paracetamol, anti-allergics...", status: "PUBLISHED", scheduledAt: new Date(Date.now() - 3 * 864e5) },
      { title: "Diwali offer - flat 20% on wellness range", type: "CAPTION", platform: "Instagram", body: "This festive season, take care of your family's health. Flat 20% off on vitamins, ORS and first-aid kits. Offer valid till 15 Nov. #HealthFirst #Pharmacy", status: "SCHEDULED", scheduledAt: new Date(Date.now() + 2 * 864e5) },
      { title: "Bulk medicine supply for retailers", type: "AD_COPY", platform: "Google Ads", body: "Looking for a reliable pharma distributor? We offer competitive rates, fast delivery and GST invoices. Get a free quote today.", status: "DRAFT" },
      { title: "Best time to take vitamin D", type: "COMMUNITY", platform: "Quora/Reddit", body: "Answering a common question: Vitamin D3 is best absorbed with a fatty meal, typically lunch or dinner...", status: "DRAFT" },
    ],
  });

  // ---------- Licences & SOPs ----------
  const licenceSeeds = [
    ["Drug Licence - Retail (Form 20)", "DRUG_LICENCE", "DL/MUM/2021/4521", "FDA Maharashtra", 800, 165],
    ["GST Registration", "GST", "27AABCP1234F1Z5", "GSTN", 900, 95],
    ["Fire Safety Permit", "PERMIT", "FS/MCGM/2022/889", "MCGM Fire Dept", 365, 210],
    ["Pharmacist Registration", "REGISTRATION", "PH/2019/33445", "Maharashtra Pharmacy Council", 1825, 700],
    ["Prescription Drug Handling SOP", "SOP", "SOP-RX-001", "Internal", null, null],
    ["Cold Chain Storage SOP", "SOP", "SOP-CC-002", "Internal", null, null],
    ["Shop Establishment Licence", "PERMIT", "SE/2020/11223", "Labour Dept", 1825, 320],
  ] as const;
  for (const [title, type, licenceNo, authority, issueDays, expiryDays] of licenceSeeds) {
    const issue = issueDays ? new Date(Date.now() - issueDays * 864e5) : null;
    const expiry = expiryDays ? new Date(Date.now() + expiryDays * 864e5) : null;
    await prisma.licenceSOP.create({
      data: {
        title, type, licenceNo, authority, issueDate: issue, expiryDate: expiry,
        documentUrl: type === "SOP" ? "/docs/" + licenceNo.toLowerCase() + ".pdf" : null,
      },
    });
  }

  // ---------- Training modules ----------
  const modules = [];
  const moduleSeeds = [
    ["Pharmacy Operations Onboarding", "Welcome module covering store layout, billing software and daily workflow.", "https://example.com/videos/onboarding"],
    ["Drug Licence & Compliance Basics", "Understand licences, GST rules and record-keeping requirements.", "https://example.com/videos/compliance"],
    ["Prescription Handling SOP", "How to verify, record and dispense prescription medicines safely.", "https://example.com/videos/rx-sop"],
    ["Customer Communication & CRM Usage", "Log calls, WhatsApp and follow-ups properly in the CRM.", "https://example.com/videos/crm-usage"],
    ["Expiry & Stock Management", "Batch tracking, FEFO method and low-stock alert handling.", "https://example.com/videos/stock"],
  ] as const;
  for (const [title, description, videoUrl] of moduleSeeds) {
    modules.push(await prisma.trainingModule.create({
      data: {
        title, description, videoUrl,
        quiz: {
          questions: [
            { q: "Which method ensures oldest stock is sold first?", options: ["FIFO", "FEFO", "LIFO", "Bulk first"], answerIndex: 1 },
            { q: "What does FEFO stand for?", options: ["First Expired First Out", "Fast Entry Fast Out", "First Entry First Order", "Final Expiry First Out"], answerIndex: 0 },
          ],
        },
      },
    }));
  }

  // Training records: employee completed 3, in progress 1; employee2 completed 1
  const recData = [
    [0, employee.id, "COMPLETED", 90], [1, employee.id, "COMPLETED", 85], [2, employee.id, "COMPLETED", 95], [3, employee.id, "IN_PROGRESS", null],
    [0, employee2.id, "COMPLETED", 80], [1, employee2.id, "IN_PROGRESS", null],
  ] as const;
  for (const [mIdx, uId, status, score] of recData) {
    await prisma.trainingRecord.create({
      data: { moduleId: modules[mIdx].id, userId: uId, status: status as TrainingStatus, score, completedAt: status === "COMPLETED" ? new Date(Date.now() - 5 * 864e5) : null },
    });
    if (score) {
      await prisma.quizAttempt.create({ data: { moduleId: modules[mIdx].id, userId: uId, score, total: 2 } });
    }
  }

  // ---------- Government inspections ----------
  await prisma.govtInspection.createMany({
    data: [
      { inspector: "Dr. Sanjay Kulkarni", designation: "Drug Inspector", department: "FDA Maharashtra", scheduledAt: new Date(Date.now() + 6 * 864e5), status: "SCHEDULED", notes: "Routine inspection of retail drug license." },
      { inspector: "Mrs. Lakshmi Iyer", designation: "Local Authority Officer", department: "BMC Health Dept", scheduledAt: new Date(Date.now() - 12 * 864e5), status: "UNDER_REVIEW", notes: "Checked pest control records and storage conditions. Report under review." },
      { inspector: "Mr. Prakash Jadhav", designation: "FDA Assistant", department: "FDA Maharashtra", scheduledAt: new Date(Date.now() - 45 * 864e5), status: "RESOLVED", notes: "Verified batch records. No discrepancies found." },
      { inspector: "Dr. Anita Deshpande", designation: "Drug Inspector", department: "FDCA", scheduledAt: new Date(Date.now() + 20 * 864e5), status: "OPEN", notes: "Complaint received re: expired stock display - inspection pending." },
    ],
  });

  // ---------- Notifications ----------
  await prisma.notification.createMany({
    data: [
      { userId: manager.id, type: NotificationType.LOW_STOCK, title: "Low stock alert", message: "Azithral 500 (batch AZ771) below reorder level.", read: false },
      { userId: manager.id, type: NotificationType.EXPIRY, title: "Expiry alert", message: "Dolo 650 batch B2312 expires in 45 days.", read: false },
      { userId: manager.id, type: NotificationType.LICENCE_RENEWAL, title: "Licence renewal due", message: "Drug Licence - Retail expires in ~165 days.", read: false },
      { userId: owner.id, type: NotificationType.FOLLOW_UP, title: "Pending follow-ups", message: "8 follow-ups scheduled this week.", read: false },
    ],
  });

  console.log("Seed complete.");
  console.log("Logins -> owner@pharmacy.com / Owner@123 | manager@pharmacy.com / Manager@123 | employee@pharmacy.com / Employee@123");
}

main().finally(() => prisma.$disconnect());
