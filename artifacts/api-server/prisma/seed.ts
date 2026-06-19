import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient({
  datasources: { db: { url: process.env.DATABASE_URL } },
});

const categories = [
  { name: 'Hair Styling', slug: 'hair-styling', icon: '💇‍♀️', description: 'Professional hair care, braiding, and styling services', order: 1 },
  { name: 'Nail Art', slug: 'nail-art', icon: '💅', description: 'Manicures, pedicures, and nail art designs', order: 2 },
  { name: 'Skincare & Facials', slug: 'skincare-facials', icon: '✨', description: 'Facial treatments, skincare consultations, and glow-ups', order: 3 },
  { name: 'Makeup', slug: 'makeup', icon: '💄', description: 'Professional makeup for all occasions', order: 4 },
  { name: 'Spa & Massage', slug: 'spa-massage', icon: '🧖‍♀️', description: 'Relaxation and therapeutic massage services', order: 5 },
  { name: 'Eyebrows & Lashes', slug: 'eyebrows-lashes', icon: '👁️', description: 'Brow shaping, threading, lash extensions', order: 6 },
  { name: 'Body Care', slug: 'body-care', icon: '🫧', description: 'Body scrubs, waxing, and body treatments', order: 7 },
  { name: 'Barbering', slug: 'barbering', icon: '💈', description: 'Professional haircuts and beard grooming for men', order: 8 },
  { name: 'Wellness', slug: 'wellness', icon: '🧘‍♀️', description: 'Yoga, meditation, and holistic wellness services', order: 9 },
  { name: 'Perfumes', slug: 'perfumes', icon: '🌸', description: 'Luxury fragrances and scent consultations', order: 10 },
];

async function main() {
  console.log('🌱 Seeding database...');

  // Seed categories
  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: { ...cat, isActive: true },
    });
  }
  console.log('✅ Categories seeded');

  // Seed admin user
  const adminHash = await bcrypt.hash('Admin@2026', 10);
  await prisma.user.upsert({
    where: { email: 'admin@casacorona.org' },
    update: {},
    create: {
      email: 'admin@casacorona.org',
      firstName: 'Casa',
      lastName: 'Admin',
      passwordHash: adminHash,
      role: 'SUPER_ADMIN',
      emailVerified: new Date(),
    },
  });

  // Seed vendor demo
  const vendorHash = await bcrypt.hash('Vendor@2026', 10);
  const vendor = await prisma.user.upsert({
    where: { email: 'vendor@demo.com' },
    update: {},
    create: {
      email: 'vendor@demo.com',
      firstName: 'Adaeze',
      lastName: 'Okafor',
      passwordHash: vendorHash,
      role: 'VENDOR',
      phone: '08012345678',
      city: 'Lekki',
      state: 'Lagos',
      emailVerified: new Date(),
    },
  });

  // Seed customer demo
  const customerHash = await bcrypt.hash('Customer@2026', 10);
  await prisma.user.upsert({
    where: { email: 'customer@demo.com' },
    update: {},
    create: {
      email: 'customer@demo.com',
      firstName: 'Chioma',
      lastName: 'Nwankwo',
      passwordHash: customerHash,
      role: 'CUSTOMER',
      city: 'Victoria Island',
      state: 'Lagos',
      emailVerified: new Date(),
    },
  });

  // Seed platform settings
  await prisma.platformSettings.upsert({
    where: { id: 'singleton' },
    update: {},
    create: {
      id: 'singleton',
      currency: 'NGN',
      registrationFee: 50000,
      monthlyFee: 10000,
      featuredFee: 25000,
      bulk3Discount: 5,
      bulk6Discount: 10,
      bulk12Discount: 20,
    },
  });

  // Seed demo business for vendor
  const hairCat = await prisma.category.findUnique({ where: { slug: 'hair-styling' } });
  if (hairCat && vendor) {
    const existingBusiness = await prisma.business.findUnique({ where: { ownerId: vendor.id } });
    if (!existingBusiness) {
      const business = await prisma.business.create({
        data: {
          name: "Adaeze's Glamour Studio",
          slug: 'adaeze-glamour-studio',
          ownerId: vendor.id,
          categoryId: hairCat.id,
          description: 'Lagos\' premier hair styling studio. We specialize in natural hair care, braiding, weaving, and all forms of hair extensions. Our team of professional stylists ensures you leave looking and feeling your best.',
          shortBio: 'Premier hair studio in Lekki, Lagos',
          phone: '08012345678',
          city: 'Lekki',
          state: 'Lagos',
          address: '14 Admiralty Way, Lekki Phase 1, Lagos',
          status: 'APPROVED',
          verified: true,
          featured: true,
          instagram: 'adaezeglamourstudio',
          approvedAt: new Date(),
          approvedBy: 'system',
        },
      });

      // Add services
      await prisma.service.createMany({
        data: [
          { businessId: business.id, name: 'Natural Hair Treatment', priceMin: 8000, duration: '90 mins', description: 'Deep conditioning and treatment for natural hair', isPopular: true, isActive: true },
          { businessId: business.id, name: 'Box Braids', priceMin: 15000, duration: '3 hours', description: 'Medium to large box braids, all lengths', isPopular: true, isActive: true },
          { businessId: business.id, name: 'Weave Installation', priceMin: 20000, duration: '2 hours', description: 'Premium weave installation with closure', isPopular: false, isActive: true },
          { businessId: business.id, name: 'Wash & Style', priceMin: 5000, duration: '1 hour', description: 'Hair wash, blow dry and styling', isPopular: false, isActive: true },
        ],
      });

      // Add subscription
      const endDate = new Date();
      endDate.setFullYear(endDate.getFullYear() + 1);
      await prisma.subscription.create({
        data: {
          businessId: business.id,
          tier: 'FEATURED',
          status: 'ACTIVE',
          startDate: new Date(),
          endDate,
          months: 12,
          amountPaid: 170000,
        },
      });
    }
  }

  // Seed more demo businesses
  const skincareCat = await prisma.category.findUnique({ where: { slug: 'skincare-facials' } });
  const nailCat = await prisma.category.findUnique({ where: { slug: 'nail-art' } });
  const makeupCat = await prisma.category.findUnique({ where: { slug: 'makeup' } });

  const demoVendors = [
    {
      email: 'glow@demo.com',
      firstName: 'Ngozi',
      lastName: 'Adeleke',
      biz: {
        name: 'Glow Republic Lagos',
        slug: 'glow-republic-lagos',
        categoryId: skincareCat?.id,
        shortBio: 'Premium skincare clinic in Victoria Island',
        city: 'Victoria Island',
        state: 'Lagos',
        featured: true,
        verified: true,
        phone: '08023456789',
      },
    },
    {
      email: 'nails@demo.com',
      firstName: 'Blessing',
      lastName: 'Chukwu',
      biz: {
        name: 'Nail Couture Abuja',
        slug: 'nail-couture-abuja',
        categoryId: nailCat?.id,
        shortBio: 'Luxury nail art studio in Wuse 2',
        city: 'Wuse 2',
        state: 'FCT',
        featured: false,
        verified: true,
        phone: '08034567890',
      },
    },
    {
      email: 'glam@demo.com',
      firstName: 'Yetunde',
      lastName: 'Afolabi',
      biz: {
        name: 'Glam Squad Ibadan',
        slug: 'glam-squad-ibadan',
        categoryId: makeupCat?.id,
        shortBio: 'Professional makeup artists for all occasions in Ibadan',
        city: 'Ibadan',
        state: 'Oyo',
        featured: false,
        verified: true,
        phone: '08045678901',
      },
    },
  ];

  const pw = await bcrypt.hash('Demo@2026', 10);
  for (const d of demoVendors) {
    const u = await prisma.user.upsert({
      where: { email: d.email },
      update: {},
      create: {
        email: d.email,
        firstName: d.firstName,
        lastName: d.lastName,
        passwordHash: pw,
        role: 'VENDOR',
        city: d.biz.city,
        state: d.biz.state,
        emailVerified: new Date(),
      },
    });
    const existing = await prisma.business.findUnique({ where: { slug: d.biz.slug } });
    if (!existing && d.biz.categoryId) {
      await prisma.business.create({
        data: {
          ...d.biz,
          categoryId: d.biz.categoryId,
          ownerId: u.id,
          status: 'APPROVED',
          approvedAt: new Date(),
          approvedBy: 'system',
        },
      });
    }
  }

  console.log('✅ Demo users and businesses seeded');
  console.log('🎉 Seeding complete!');
  console.log('\nDemo accounts:');
  console.log('  Admin:    admin@casacorona.org / Admin@2026');
  console.log('  Vendor:   vendor@demo.com / Vendor@2026');
  console.log('  Customer: customer@demo.com / Customer@2026');
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
