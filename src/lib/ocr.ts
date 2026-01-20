interface OCRResult {
  text: string
  amount: number | null
  reference: string | null
  timestamp: Date | null
}

export async function performOCR(imageBuffer: Buffer): Promise<OCRResult> {
  const apiKey = process.env.GOOGLE_VISION_API_KEY!
  
  const base64Image = imageBuffer.toString('base64')
  
  const response = await fetch(
    `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        requests: [
          {
            image: {
              content: base64Image,
            },
            features: [
              {
                type: 'TEXT_DETECTION',
              },
            ],
          },
        ],
      }),
    }
  )

  const data = await response.json()
  const text = data.responses?.[0]?.fullTextAnnotation?.text || ''

  return {
    text,
    ...parseOCRText(text),
  }
}

function parseOCRText(text: string): Omit<OCRResult, 'text'> {
  const result: Omit<OCRResult, 'text'> = {
    amount: null,
    reference: null,
    timestamp: null,
  }

  const amountPatterns = [
    /(?:₡|CRC|colones?)\s*(\d{1,3}(?:[,.\s]\d{3})*(?:[.,]\d{2})?)/i,
    /(\d{1,3}(?:[,.\s]\d{3})*(?:[.,]\d{2})?)\s*(?:₡|CRC|colones?)/i,
    /(?:monto|total|amount)[\s:]*(\d{1,3}(?:[,.\s]\d{3})*(?:[.,]\d{2})?)/i,
  ]

  for (const pattern of amountPatterns) {
    const match = text.match(pattern)
    if (match) {
      const amountStr = match[1].replace(/[,.\s]/g, '')
      const amount = parseInt(amountStr, 10)
      if (!isNaN(amount) && amount > 0) {
        result.amount = amount
        break
      }
    }
  }

  const refPatterns = [
    /(?:ref(?:erencia)?|reference|comprobante)[\s:#]*([A-Z0-9]{6,})/i,
    /([A-Z0-9]{8,})/,
  ]

  for (const pattern of refPatterns) {
    const match = text.match(pattern)
    if (match) {
      result.reference = match[1]
      break
    }
  }

  const datePatterns = [
    /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/,
    /(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/,
  ]

  for (const pattern of datePatterns) {
    const match = text.match(pattern)
    if (match) {
      try {
        let year, month, day, hour, minute, second
        
        if (match[0].startsWith('20')) {
          [, year, month, day, hour, minute, second] = match
        } else {
          [, day, month, year, hour, minute, second] = match
        }

        year = year.length === 2 ? `20${year}` : year
        
        const dateStr = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}T${hour.padStart(2, '0')}:${minute.padStart(2, '0')}:${(second || '00').padStart(2, '0')}`
        const date = new Date(dateStr)
        
        if (!isNaN(date.getTime())) {
          result.timestamp = date
          break
        }
      } catch (e) {
      }
    }
  }

  return result
}

interface ValidationResult {
  score: number
  flags: string[]
}

export function validateOCR(
  ocrAmount: number | null,
  ocrTimestamp: Date | null,
  expectedAmount: number,
  eventStartsAt: Date
): ValidationResult {
  const flags: string[] = []
  let score = 1.0

  if (ocrAmount === null) {
    flags.push('amount_not_found')
    score -= 0.5
  } else if (ocrAmount !== expectedAmount) {
    flags.push('amount_mismatch')
    score -= 0.3
  }

  if (ocrTimestamp === null) {
    flags.push('timestamp_not_found')
    score -= 0.2
  } else {
    const windowStart = new Date(eventStartsAt.getTime() - 12 * 60 * 60 * 1000)
    const windowEnd = new Date(eventStartsAt.getTime() + 1 * 60 * 60 * 1000)
    
    if (ocrTimestamp < windowStart || ocrTimestamp > windowEnd) {
      flags.push('timestamp_out_of_range')
      score -= 0.2
    }
  }

  return {
    score: Math.max(0, score),
    flags,
  }
}
