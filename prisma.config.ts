import {
	defineConfig,
	postgres15,
	postgresDriver,
	prisma7Schema,
} from '@prisma/orm-postgres/config'
import 'dotenv/config'
import { definePrismaConfig } from 'prisma/config'

export default definePrismaConfig({
	orm: defineConfig({
		contract: prisma7Schema('prisma/schema.prisma', {
			requiredCapabilities: [...postgres15, ...postgresDriver],
		}),
		db: { connection: process.env.DATABASE_URL },
		migrations: { dir: 'prisma/migrations' },
		output: 'prisma/contract',
	}),
	// Where `prisma skills sync` copies its skills: .claude for Claude, and .agents
	// for Codex.
	skills: { agents: ['claude', 'agents'] },
})
