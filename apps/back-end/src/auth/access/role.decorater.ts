import { SetMetadata } from '@nestjs/common';

export const featureAccesses = (...args: string[]) => SetMetadata('featureAccesses', args);