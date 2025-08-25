import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { UserEntity } from "./user.entity";
import { UserService } from "./user.service";
import { UserController } from "./user.controller";
import { RbacService } from "src/auth/access/rabc.service";
// import { RoleEntity } from "src/auth/access/entity/role.entity";

@Module({
    imports: [TypeOrmModule.forFeature([UserEntity])],
    controllers:[UserController],
    providers: [UserService,RbacService]

})

export class userModule {
}