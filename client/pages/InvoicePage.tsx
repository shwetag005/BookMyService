import {
  useEffect,
  useState,
} from "react";

import {
  useParams,
} from "react-router-dom";

import {
  api,
} from "@/lib/api";

import Invoice from "@/components/Invoice";

export default function InvoicePage() {

  const { id } =
    useParams();

  const [booking,
    setBooking] =
    useState(null);

  useEffect(() => {

    if (!id) return;

    api.get(
      `/bookings/${id}`
    )

      .then(setBooking)

      .catch(console.log);

  }, [id]);

  if (!booking) {

    return (
      <div>
        Loading...
      </div>
    );
  }

  return (
    <Invoice
      booking={booking}
    />
  );
}