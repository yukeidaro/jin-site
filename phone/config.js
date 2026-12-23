window.JIN_PHONE_CONFIG = {
  "apiBase": "https://vkfqeyjtrrliutruhdnh.supabase.co/functions/v1",
  "pricingConfirmed": false,
  "heroAiNames": [
    "AI",
    "Muse",
    "Grok Bot",
    "OpenClaw",
    "Claude",
    "ChatGPT",
    "Gemini"
  ],
  "heroRecordings": [
    { "name": "Assistant 1", "src": "/ja/phone/img/rec-muse-mock-en.mp4", "poster": "/ja/phone/img/rec-muse-mock-en.webp", "width": 720, "height": 1296, "label": "AI assistant screen 1", "notes": false },
    { "name": "Assistant 2", "src": "/ja/phone/img/rec-grok-bot-mock-en.mp4", "poster": "/ja/phone/img/rec-grok-bot-mock-en.webp", "width": 720, "height": 1296, "label": "AI assistant screen 2", "notes": false },
    { "name": "Assistant 3", "src": "/ja/phone/img/rec-dots-mock-en.mp4", "poster": "/ja/phone/img/rec-dots-mock-en.webp", "width": 720, "height": 1296, "label": "AI assistant screen 3", "notes": false }
  ],
  "plans": [
    {
      "id": "standard",
      "name": "Standard",
      "monthlyYenTaxIncluded": 0,
      "includes": [
        "One 050 number",
        "AI-assisted outgoing and incoming calls",
        "Call history and transcripts"
      ],
      "notes": []
    }
  ],
  "campaign": {
    "enabled": false,
    "label": "Pre-orders open",
    "title": "We will email applicants in order",
    "benefits": [
      "Launch updates by email",
      "Identity verification and number issuance in order after launch"
    ],
    "extraBenefit": null,
    "period": null,
    "conditions": [
      "Pre-ordering is free.",
      "We will email you when a launch date is set."
    ]
  },
  "consentVersion": "phone-preorder-v1",
  "locale": "en-US",
  "basePath": "/phone/",
  "useCases": {
    "reserve": "Bookings, changes and cancellations",
    "callback": "Return calls",
    "inquiry": "Questions",
    "undecided": "Not sure yet"
  },
  "aiTools": {
    "claude": "Claude",
    "chatgpt": "ChatGPT",
    "gemini": "Gemini",
    "other": "Other",
    "none": "Not using AI yet"
  },
  "ui": {
    "welcomeCanceledHeading": "Payment not completed",
    "welcomeCanceledMessage": "We have received your pre-order.\nWe will email you about payment options.",
    "welcomeCanceledTitle": "Payment not completed | Jin Phone",
    "welcomePendingHeading": "Checking your payment",
    "welcomePendingMessage": "We will email you once your payment is confirmed.",
    "welcomeUnavailableHeading": "After checkout",
    "welcomeUnavailableMessage": "This page is for people returning from checkout.",
    "welcomePaidHeading": "Payment confirmed",
    "welcomePaidMessage": "Thank you. We will email you about the launch.",
    "welcomeErrorHeading": "We could not confirm your payment",
    "welcomeErrorMessage": "If you have completed payment, we will follow up by email.",
    "useRequired": "Choose the kind of call you want help with.",
    "aiRequired": "Choose the AI you use.",
    "suggestReserve": "Your AI could call to book, change or cancel an appointment.",
    "suggestCallback": "Your AI could answer return calls and leave a transcript for you.",
    "suggestInquiry": "Your AI could call a service desk with your questions.",
    "suggestUndecided": "Start with a booking that needs a phone call, or a return call you cannot answer.",
    "suggestClaude": " We will share the steps for connecting Claude before launch.",
    "suggestKnownAi": " We will confirm support for your AI before launch.",
    "suggestOtherAi": " We will share supported assistants and connection details before launch.",
    "quizResult": "Result",
    "recordingCaption": "Recorded from the actual screen.",
    "nameRequired": "Enter your name using no more than 100 characters.",
    "emailRequired": "Enter a valid email address.",
    "planRequired": "Choose a plan.",
    "noteTooLong": "Keep your note to 500 characters or fewer.",
    "consentRequired": "Agree to the privacy notice and launch emails.",
    "nameInvalid": "Enter your name again.",
    "useInvalid": "Choose the kind of call again.",
    "aiInvalid": "Choose your AI again.",
    "consentInvalid": "Review the consent statement and check the box.",
    "submitBusy": "Sending...",
    "submit": "Submit pre-order",
    "honeypotError": "We could not send your pre-order. Reload the page and try again.",
    "sending": "Sending your pre-order.",
    "fieldErrors": "Check the highlighted fields, then submit again.",
    "rateLimited": "We are busy right now. Wait a little, then select Submit pre-order again.",
    "invalidPayload": "Check your details, then submit again.",
    "submitError": "We could not send your pre-order. Your details are still here. Select Submit pre-order to try again.",
    "paymentLater": "We will email you about payment. No payment is needed now.",
    "previewPaymentSource": "* This placeholder price is for local testing only. It is not the actual price.",
    "confirmedPriceSource": "* These prices are confirmed.",
    "completeHeading": "Pre-order received",
    "completeTitle": "Pre-order received | Jin Phone",
    "timeoutError": "The request timed out. Your details are still here. Select Submit pre-order to try again.",
    "networkError": "We could not connect. Your details are still here. Check your connection, then select Submit pre-order again.",
    "checkoutBusy": "Preparing checkout.",
    "checkoutError": "Your pre-order has been received. Payment is not ready yet. We will email you.",
    "previewCaption": "Pricing preview (local testing only)",
    "planCaption": "Jin Phone plans",
    "monthly": "Monthly",
    "currencyUnit": "JPY, tax included",
    "priceMarker": "*",
    "previewPriceSource": "* This placeholder price is for local testing only.",
    "aiName": "your AI",
    "planLabel": "{name} {amount} JPY per month, tax included",
    "titleReserve": [
      "Let AI make booking calls"
    ],
    "titleCallback": [
      "Let AI answer return calls"
    ],
    "titleInquiry": [
      "Let AI ask your questions"
    ],
    "titleUndecided": [
      "Find a call to hand over"
    ]
  }
};
