import { spawnSync } from 'node:child_process'

import { rootPath } from './lib/root.mjs'

// `pnpm dev` runs this before Next.js so the agent skills follow the latest
// upstream advice. Development works without the newest skills, so a failure
// (such as being offline) only prints a warning.
const updateSkills = ({ args, command, label }) => {
	console.log(`\n› ${label}`)
	const { signal, status } = spawnSync(command, args, {
		cwd: rootPath,
		stdio: 'inherit',
		timeout: 60_000,
	})
	// Ctrl+C stops `pnpm dev` instead of moving on to the next step.
	if (signal === 'SIGINT' || status === 130) process.exit(130)
	if (status !== 0) {
		console.warn(`\n! ${label} failed. Continuing with the current skills.`)
	}
}

// Prisma's own skills come from the installed packages, so they match the
// version in use.
updateSkills({
	args: ['skills', 'sync'],
	command: 'prisma',
	label: 'Syncing Prisma skills',
})
// The rest come from their GitHub repositories: this project's
// (skills-lock.json) and the global ones in the home folder.
updateSkills({
	args: [
		// Without this, pnpm retries for over a minute when offline.
		'--config.fetch-retries=0',
		'dlx',
		'skills',
		'update',
		'--project',
		'--global',
		'--yes',
	],
	command: 'pnpm',
	label: 'Updating project and global skills',
})
