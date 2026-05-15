import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ 
  subsets: ['latin'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Pupilfirst AI Course Creator',
  description: 'Create comprehensive courses with AI assistance — powered by GPT-4o and DALL·E',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-dark-primary text-white antialiased`}>
        {children}
      </body>
    </html>
  )
}
