import { bootstrapHttpApi } from '../../../packages/shared/src/platform/bootstrap';
import { ManagementApiModule } from './management-api.module';

void bootstrapHttpApi(ManagementApiModule, 'Fusha Management API');
