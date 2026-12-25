import postgres from '@prisma/orm-postgres/runtime'
import { contractFromJson } from '@prisma/orm-postgres/static'
import 'dotenv/config'

import type { Contract } from '../../prisma/contract/contract'

import contractJson from '../../prisma/contract/contract.json'

const url = process.env.DATABASE_URL

if (!url) {
	throw new Error(
		'DATABASE_URL environment variable is not set. Please configure your database connection.',
	)
}

export const prisma = postgres({
	contract: contractFromJson<Contract>(contractJson),
	url,
})
