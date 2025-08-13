import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { ModulePage } from './module.page.entity';
import { ActionEnum } from '../enum/action.enum';



@Entity('actions')
export class Action {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    actionUrl: string;
    
    @Column({
        type: 'simple-array',
        enum: ActionEnum
    })
    action: string[];
    
    @Column()
    roleIsActive: boolean;

    @ManyToOne(() => ModulePage, (modulePage) => modulePage.action)
    modulePage: ModulePage;

    
}