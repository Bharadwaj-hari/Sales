import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { UserEntity } from "./user.entity";
import { UserService } from "./user.service";
import { UserController } from "./user.controller";
import { RoleEntity } from "src/auth/access/entity/role.entity";

@Module({
    imports: [TypeOrmModule.forFeature([UserEntity,RoleEntity])],
    controllers:[UserController],
    providers: [UserService]

})

export class userModule {
}