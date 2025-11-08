'use server';
import * as Sentry from "@sentry/nextjs";
import { prisma } from "@/db/prisma";
import { revalidatePath } from "next/cache";

export async function createTicket(prevState: {success: boolean; message: String}, formData: FormData): Promise<{success: boolean; message: string}> {
  try {
    // throw new Error("Simulated prisma error for Sentry testing");

    const subject = formData.get('subject') as string;
    const description = formData.get('description') as string;
    const priority = formData.get('priority') as string;

    if(!subject || !description || !priority) {
        Sentry.captureMessage('Validation Error: Missing fields in ticket creation', 'warning');
        return { success: false, message: 'All fields are required' };
    }

    // create ticket
    const ticket = await prisma.ticket.create({
      data: {
        subject, description, priority
      }
    });

    Sentry.addBreadcrumb({
        category: 'ticket',
        message: `Ticket created with ID: ${ticket.id}`,
        level: 'info',
    });

    Sentry.captureMessage(`Ticket created successfully with ID: ${ticket.id}`);
    revalidatePath('/tickets');

    return { success: true, message: 'Ticket created successfully' };

  } catch (error) {
    Sentry.captureException(error as Error, {
        extra: { formData: Object.fromEntries(formData.entries()) },
  });
    return { success: false, message: 'An error occured while creating the ticket' };
  }

}