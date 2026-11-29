import { bootstrapHttpApi } from '../../../packages/shared/src/platform/bootstrap';
import { CustomerApiModule } from './customer-api.module';

void bootstrapHttpApi(CustomerApiModule, 'Fusha Customer API');
