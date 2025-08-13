import VerticalBarGraph from "../common/BarGraph/VerticalBarGraph"



const VerticalBarGraphExample = () => {

    return (
        <VerticalBarGraph
            title="Monthly Sales"
            className=""
            subheader="Estimated units sold (MW) in 2024"
            chart={{
                categories: [
                    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
                ],
                series: [
                    {
                        name: 'Product 1',
                        data: [180, 220, 260, 300, 350, 380, 400, 420, 390, 360, 330, 310]
                    },
                    {
                        name: 'Product 2',
                        data: [150, 170, 190, 210, 230, 250, 260, 270, 260, 250, 240, 230]
                    }
                ],
            }}
        />
    )
}


export default VerticalBarGraphExample