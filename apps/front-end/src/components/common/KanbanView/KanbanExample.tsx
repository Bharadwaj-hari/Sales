import { useKanbanActions } from '../../../store/kanbanView.store';
import KanbanBoard from './KanbanView';
import { initialData } from './testData';


const KanbanExample = () => {

    let { createColumn } = useKanbanActions()
    const hardCodedData = initialData

    return (
        <KanbanBoard
            // kanbandata={{ columns: {}, columnOrder: [] }}
            kanbandata={hardCodedData}
            setKanbanData={() => { }}
            addColumn={createColumn}
            updateCard={() => { }}
            addTask={() => { }}
            updateColumn={() => { }}
            deleteColumn={() => { }}
        />
    );
};

export default KanbanExample;