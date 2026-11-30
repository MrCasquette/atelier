#!/usr/bin/env bun
import { testApi } from '../../../scripts/lib/test-api';

process.exit(await testApi({ product: 'echoppe', port: 5434 }));
