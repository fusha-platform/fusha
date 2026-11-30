import { Global, Module } from '@nestjs/common';
import { EmailSender } from './email-sender';

@Global()
@Module({ providers: [EmailSender], exports: [EmailSender] })
export class EmailModule {}
