import Timeline from "../common/Timeline/Timeline";


const ActivityTimeline = () => {

    const eventItems = [
        { id: '1', title: 'User Registered', time: '2025-07-08T09:00:00Z' },
        { id: '2', title: 'Email Verified', time: '2025-07-08T10:00:00Z' },
        { id: '3', title: 'Profile Completed', description: 'User added phone and address', time: '2025-07-08T10:30:00Z' },
        { id: '4', title: 'First Purchase', description: 'Order ID: #1423', time: '2025-07-08T11:00:00Z' },
    ];

    return (

        <Timeline
            title="User Activity"
            subheader=""
            items={eventItems}
        />
    )
}

export default ActivityTimeline