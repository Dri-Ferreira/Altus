import { Module } from '@nestjs/common';
import { AuthenticationModule } from './authentication/authentication.module';
import { WorkspacesModule } from './workspaces/workspaces.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [AuthenticationModule, WorkspacesModule, UsersModule],
})
export class PlatformModule {}
