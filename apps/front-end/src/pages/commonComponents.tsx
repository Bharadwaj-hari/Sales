import DatePicker from "../components/common/DatePicker/DatePicker";
import SearchInput from "../components/common/SearchInput/SearchInput";
import MultiSelectDropdown from "../components/common/Select/Select";
import Chip from "../components/common/Chip/Chip";
import Accordion from "../components/common/Accordion/Accordion";
import { useState } from "react";
import GenericTable from "./tableExample";
interface Entity {
  id: string;
  code: string;
  name: string;
  description: string;
  sourceTime: string;
  createdAt: string;
}

const demoData: Entity[] = [
  {
    id: "ENT-001",
    code: "CODE-001",
    name: "Alpha Component",
    description: "This is a placeholder entity used in demos.",
    sourceTime: "4 days",
    createdAt: "2025-07-10T10:00:00Z",
  },
  {
    id: "ENT-002",
    code: "CODE-002",
    name: "Beta Component",
    description: "Generic entity for display.",
    sourceTime: "2 days",
    createdAt: "2025-07-12T14:30:00Z",
  },
];

const CommonComponents = () => {
    const [singleDate, setSingleDate] = useState<Date | null>(null);
    const [rangeDate, setRangeDate] = useState<{ startDate: Date | null; endDate: Date | null } | null>(null);
    const [selectedFruits, setSelectedFruits] = useState<typeof options>([]);

    const options = [
    { label: 'Apple', value: 'apple' },
    { label: 'Mango', value: 'mango' },
    { label: 'Banana', value: 'banana' },
    { label: 'Orange', value: 'orange' },
];


    const accordionData = [
        {
            title: 'What is your return policy?',
            content: 'You can return any product within 30 days of purchase.'
        },
        {
            title: 'How long does shipping take?',
            content: 'Shipping usually takes 3-5 business days.'
        },
        {
            title: 'Do you ship internationally?',
            content: 'Yes, we ship to over 50 countries worldwide.'
        }
    ];

    return (
        <div>
            <div className="flex gap-6 items-center mt-6 h-10">

                <DatePicker
                    selectedDate={singleDate}
                    onChange={(date) => {
                        console.log('Single:', date);
                        setSingleDate(date as Date);
                    }}
                    mode="single"
                    isClearable
                />
                <DatePicker
                    selectedDate={rangeDate}
                    onChange={(range) => {
                        console.log('Range:', range);
                        setRangeDate(range as { startDate: Date | null; endDate: Date | null });
                    }}
                    mode="range"
                    isClearable
                    placeholder="Select date range"
                />
                <div className="w-[150px] h-10 ">
                    <MultiSelectDropdown
                        options={options}
                        selectedOptions={selectedFruits}
                        onChange={setSelectedFruits}
                        placeholder="Choose single"
                        multiple={false}
                    />
                </div>
                <div className="w-[150px] h-10 ">
                    <MultiSelectDropdown
                        options={options}
                        selectedOptions={selectedFruits}
                        onChange={setSelectedFruits}
                        placeholder="Choose multiple"
                        multiple={true}
                    />
                </div>
                <div className="h-10">
                    <SearchInput onChange={() => console.log('search is working')} value="Search" placeholder="Search..." debounceDelay={400} />
                </div>
            </div>
            <div className="flex mt-6 gap-4">
                <Chip name="Success" colorBase="green" />
                <Chip name="Failed" colorBase="red" />
                <Chip name="Pending" colorBase="blue" />
            </div>
            <Accordion items={accordionData} multipleOpen={false} className="mt-4" />
            <GenericTable/>
        </div>
    )
}

export default CommonComponents;