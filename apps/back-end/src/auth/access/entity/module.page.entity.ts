
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany } from 'typeorm';
import { Action } from './actions.entity';
import { ModuleEntity } from './module.entity';


@Entity('module_pages')
export class ModulePage {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({default:"NA"})
    modulePage: string;

    @Column({default:"NA"})
    modulePageUrl: string;

    @ManyToOne(() => ModuleEntity, (module) => module.modulePageConnection)
    module: ModuleEntity;

    @OneToMany(() => Action, (action) => action.modulePage,{cascade:true})
    action: Action[];
}
