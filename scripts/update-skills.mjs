import { spawnSync } from 'node:child_process'

import { rootPath } from './lib/root.mjs'

// `pnpm deps:update` runs this after updating the packages, so the agent skills
// move forward with them. Development works without the newest skills, so a
// failure (such as being offline) only prints a warning.
const updateSkills = ({ args, command, label }) => {
	console.log(`\n› ${label}`)
	const { signal, status } = spawnSync(command, args, {
		cwd: rootPath,
		stdio: 'inherit',
		timeout: 60_000,
	})
	// Ctrl+C stops here instead of moving on to the next step.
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
// The rest come from their GitHub repositories, listed in skills-lock.json. Global
// skills in the home folder are left alone.
updateSkills({
	args: [
		// Without this, pnpm retries for over a minute when offline.
		'--config.fetch-retries=0',
		'dlx',
		'skills',
		'update',
		'--project',
		'--yes',
	],
	command: 'pnpm',
	label: 'Updating project skills',
})
