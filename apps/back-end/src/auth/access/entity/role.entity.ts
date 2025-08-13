import { Role } from "src/config/enum/role.enum";
import { UserEntity } from "src/modules/user/user.entity";
import { BeforeInsert, Column, Entity, JoinTable, ManyToMany, OneToMany, PrimaryColumn, PrimaryGeneratedColumn } from "typeorm";
import { ModuleEntity } from "./module.entity";

@Entity()
export class RoleEntity {

  @PrimaryColumn({default:Math.random()})
  id: string;

  @Column({
    type: 'enum',
    enum: Role,
    unique: true, // Ensures the role is unique in the system
  })
  name: Role;

  @OneToMany(() => UserEntity, (user) => user.role)
  users: UserEntity[];


  @ManyToMany(() => ModuleEntity, (module) => module.role)
  module: ModuleEntity[]

  @BeforeInsert()
  setId() {
    const randomNum = Math.floor(Math.random() * 1000000); // Generates a random whole number
    const timestamp = Date.now(); // Get the current timestamp
    this.id = this.name + '-' + randomNum + '-' + timestamp; // Set the id as name + random number + timestamp
  }


}