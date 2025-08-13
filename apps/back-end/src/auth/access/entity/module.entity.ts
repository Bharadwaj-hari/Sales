
import { Entity, PrimaryGeneratedColumn, Column, OneToMany, ManyToMany, JoinTable } from 'typeorm';
import { ModulePage } from './module.page.entity';
import { RoleEntity } from './role.entity';


@Entity('module')
export class ModuleEntity {
    @PrimaryGeneratedColumn()
    moduleId: string;

    @Column({default:"NA"})
    moduleName: string;

    @OneToMany(() => ModulePage, (ModulePage) => ModulePage.module,{ cascade: true })
    modulePageConnection: ModulePage[];
   
    @ManyToMany(()=>RoleEntity,(role)=>role.module,{ cascade: true })
    @JoinTable()
    role:RoleEntity[]
    
}
