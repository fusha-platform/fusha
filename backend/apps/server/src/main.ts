import { bootstrapHttpApi } from '../../../packages/shared/src/platform/bootstrap';
import { API_SURFACES } from './api-surfaces';
import { ServerModule } from './server.module';

void bootstrapHttpApi(ServerModule, API_SURFACES);
