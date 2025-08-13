import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import SimpleCard from '../Card';
import { Product } from 'interface/distributor.interface';

const meta: Meta<typeof SimpleCard> = {
  title: 'Components/SimpleCard',
  component: SimpleCard,
};

export default meta;


type Story = StoryObj<typeof SimpleCard>;

export const Default: Story = {
  args: {
    heading: '500W Solar Panel',
    tags: ['500W', 'Mono', 'Tier-1'],
    product: {
    id: 1,
    heading: "Solar Panel Set",
    wattPeak: 333,
    tags: ["Solar", "Panel", "Cell", "Batteries"],
    stocks: [
      {
        id: 2,
        location: "Bangalore",
        stockStatus: "Stock Available",
        stockCount: 22,
        price: "23,000"
      },
      {
        id: 3,
        location: "Delhi",
        stockStatus: "Limited Stocks",
        stockCount: 15,
        price: "23,500"
      },
      {
        id: 4,
        location: "Mumbai",
        stockStatus: "Not available",
        stockCount: 8,
        price: "24,000"
      },
      {
        id: 5,
        location: "Chennai",
        stockStatus: "Limited Stocks",
        stockCount: 12,
        price: "22,500"
      }
    ]
  },
    handler: ()=> console.log("Handler"),
  },
};
