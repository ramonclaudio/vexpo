#!/usr/bin/env node
import { spawnSync } from 'node:child_process';

const { npm_config_package, ...env } = process.env;
const args = ['--yes', '--package=create-expo-app@latest', '--', 'create-expo-app', ...process.argv.slice(2), '--template', '@ramonclaudio/vexpo'];
const result = spawnSync('npx', args, { stdio: 'inherit', env, shell: process.platform === 'win32' });
process.exit(result.status ?? 1);
