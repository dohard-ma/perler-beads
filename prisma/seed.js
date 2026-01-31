/**
 * Prisma 数据库种子数据
 * 用于初始化管理后台系统数据
 */

const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')
const prisma = new PrismaClient()

async function main() {
    console.log('🚀 开始初始化管理后台系统...')

    // 1. 创建超级管理员
    const hashedPw = await bcrypt.hash('admin123456', 10)
    const admin = await prisma.admin.upsert({
        where: { username: 'super_admin' },
        update: {},
        create: {
            username: 'super_admin',
            passwordHash: hashedPw,
            role: 'SYSTEM_ADMIN',
            name: '系统总管',
        },
    })

    console.log('✅ 创建超级管理员账号:', admin.username)

    // 2. 创建示例推广员（可选）
    const promoterPw = await bcrypt.hash('promoter123', 10)
    const promoter = await prisma.admin.upsert({
        where: { username: 'promoter_demo' },
        update: {},
        create: {
            username: 'promoter_demo',
            passwordHash: promoterPw,
            role: 'PROMOTER',
            name: '示例推广员',
        },
    })

    console.log('✅ 创建示例推广员账号:', promoter.username)

    // 3. 初始化系统配置
    await prisma.systemConfig.upsert({
        where: { key: 'GLOBAL_WAIT_TIME' },
        update: {},
        create: {
            key: 'GLOBAL_WAIT_TIME',
            value: '10',
            description: '两次生图之间的最小间隔秒数（静默截流）',
        },
    })

    await prisma.systemConfig.upsert({
        where: { key: 'DEFAULT_CODE_QUOTA' },
        update: {},
        create: {
            key: 'DEFAULT_CODE_QUOTA',
            value: '10',
            description: '新邀请码的默认额度',
        },
    })

    await prisma.systemConfig.upsert({
        where: { key: 'MAINTENANCE_MODE' },
        update: {},
        create: {
            key: 'MAINTENANCE_MODE',
            value: 'false',
            description: '系统维护模式（true/false）',
        },
    })

    await prisma.systemConfig.upsert({
        where: { key: 'AI_API_ENDPOINT' },
        update: {},
        create: {
            key: 'AI_API_ENDPOINT',
            value: '',
            description: 'AI API 服务地址',
        },
    })

    await prisma.systemConfig.upsert({
        where: { key: 'AI_API_KEY' },
        update: {},
        create: {
            key: 'AI_API_KEY',
            value: '',
            description: 'AI API 密钥',
        },
    })

    console.log('✅ 初始化系统配置')

    // 4. 创建默认 AI 风格配置
    const style1 = await prisma.style.upsert({
        where: { id: 1 },
        update: {},
        create: {
            name: '32位像素风格',
            prompt:
                'pixel art, bead sprite style, highly detailed 8-bit, perler bead pattern, isolation background, clean edges, vibrant colors, retro gaming aesthetic, top-down view',
            negativePrompt:
                'blurry, 3d render, realistic, photograph, low quality, distorted',
            version: 1,
            displayOrder: 1,
            isActive: true,
        },
    })

    const style2 = await prisma.style.upsert({
        where: { id: 2 },
        update: {},
        create: {
            name: '可爱卡通风格',
            prompt:
                'cute kawaii style, pixel art, perler bead design, chibi character, pastel colors, simple shapes, adorable expression, white background',
            negativePrompt:
                'realistic, detailed, complex, dark colors, scary, blurry',
            version: 1,
            displayOrder: 2,
            isActive: true,
        },
    })

    console.log('✅ 创建默认风格配置:', style1.name, ',', style2.name)

    // 5. 创建示例邀请码（用于测试）
    const testCode = await prisma.accessCode.create({
        data: {
            code: 'TEST123456',
            totalQuota: 100,
            usedQuota: 0,
            adminId: admin.id,
            note: '测试邀请码 - 请勿用于生产环境',
            isActive: true,
        },
    })

    console.log('✅ 创建测试邀请码:', testCode.code)

    console.log('\n🎉 管理后台系统初始化完成！')
    console.log('\n📋 登录信息：')
    console.log('   超级管理员: super_admin / admin123456')
    console.log('   推广员示例: promoter_demo / promoter123')
    console.log('   测试邀请码: TEST123456 (额度: 100)')
    console.log('\n⚠️  请访问 /admin/login 登录管理后台')
    console.log('⚠️  生产环境请立即修改默认密码！\n')
}

main()
    .catch((e) => {
        console.error('❌ 初始化失败:', e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
