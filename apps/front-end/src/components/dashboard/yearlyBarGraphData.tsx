import HorizontalBarGraph from "../common/BarGraph/HorizontalBarGraph"



const YearlyBarGraphData = () => {

    return (

        <div className="col-span-1 md:col-span-2 lg:col-span-2">
            <HorizontalBarGraph
                title="Conversion Rates"
                subheader="(+43%) than last year"
                chart={{
                    categories: ['Italy', 'Japan', 'China', 'Canada', 'France'],
                    series: [
                        { name: '2022', data: [44, 55, 41, 64, 22] },
                        { name: '2023', data: [53, 32, 33, 52, 13] },
                    ],
                }}
                className="w-full"
            />
        </div>
    )
}

export default YearlyBarGraphData