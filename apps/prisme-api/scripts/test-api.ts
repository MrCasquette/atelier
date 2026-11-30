#!/usr/bin/env bun
import { testApi } from '../../../scripts/lib/test-api';

process.exit(await testApi({ product: 'prisme', port: 5435 }));
