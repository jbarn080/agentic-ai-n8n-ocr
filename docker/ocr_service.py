#!/usr/bin/env python3
"""
OCR Service using Tesseract
Provides REST API for text extraction from images and PDFs
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import pytesseract
from PIL import Image
import pdf2image
import os
import tempfile
import logging
from datetime import datetime

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Initialize Flask app
app = Flask(__name__)
CORS(app)

# Configuration
UPLOAD_FOLDER = '/tmp/ocr'
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'bmp', 'tiff', 'pdf'}
MAX_FILE_SIZE = 16 * 1024 * 1024  # 16MB

os.makedirs(UPLOAD_FOLDER, exist_ok=True)


def allowed_file(filename):
    """Check if file extension is allowed"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def extract_text_from_image(image_path):
    """Extract text from image using Tesseract OCR"""
    try:
        image = Image.open(image_path)
        
        # Perform OCR
        text = pytesseract.image_to_string(image)
        
        # Get confidence scores
        data = pytesseract.image_to_data(image, output_type=pytesseract.Output.DICT)
        confidences = [int(conf) for conf in data['conf'] if int(conf) > 0]
        avg_confidence = sum(confidences) / len(confidences) if confidences else 0
        
        return {
            'text': text.strip(),
            'confidence': avg_confidence / 100,
            'language': 'eng',
            'page_count': 1
        }
    except Exception as e:
        logger.error(f"Error extracting text from image: {str(e)}")
        raise


def extract_text_from_pdf(pdf_path):
    """Extract text from PDF by converting to images first"""
    try:
        # Convert PDF to images
        images = pdf2image.convert_from_path(pdf_path)
        
        all_text = []
        all_confidences = []
        
        for i, image in enumerate(images):
            logger.info(f"Processing page {i + 1} of {len(images)}")
            
            # Extract text from page
            text = pytesseract.image_to_string(image)
            all_text.append(text)
            
            # Get confidence
            data = pytesseract.image_to_data(image, output_type=pytesseract.Output.DICT)
            confidences = [int(conf) for conf in data['conf'] if int(conf) > 0]
            if confidences:
                all_confidences.extend(confidences)
        
        combined_text = '\n\n--- Page Break ---\n\n'.join(all_text)
        avg_confidence = sum(all_confidences) / len(all_confidences) if all_confidences else 0
        
        return {
            'text': combined_text.strip(),
            'confidence': avg_confidence / 100,
            'language': 'eng',
            'page_count': len(images)
        }
    except Exception as e:
        logger.error(f"Error extracting text from PDF: {str(e)}")
        raise


@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'service': 'OCR Service',
        'timestamp': datetime.now().isoformat()
    })


@app.route('/ocr', methods=['POST'])
def perform_ocr():
    """Main OCR endpoint"""
    try:
        # Check if file is present
        if 'file' not in request.files:
            return jsonify({'error': 'No file provided'}), 400
        
        file = request.files['file']
        
        # Check if file is selected
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        # Check file extension
        if not allowed_file(file.filename):
            return jsonify({
                'error': 'Invalid file type',
                'allowed_types': list(ALLOWED_EXTENSIONS)
            }), 400
        
        # Save file temporarily
        file_ext = file.filename.rsplit('.', 1)[1].lower()
        temp_file = tempfile.NamedTemporaryFile(
            delete=False,
            suffix=f'.{file_ext}',
            dir=UPLOAD_FOLDER
        )
        file.save(temp_file.name)
        temp_file.close()
        
        logger.info(f"Processing file: {file.filename}")
        
        # Extract text based on file type
        if file_ext == 'pdf':
            result = extract_text_from_pdf(temp_file.name)
        else:
            result = extract_text_from_image(temp_file.name)
        
        # Clean up temp file
        os.unlink(temp_file.name)
        
        # Add metadata
        result['filename'] = file.filename
        result['processed_at'] = datetime.now().isoformat()
        result['file_type'] = file_ext
        
        logger.info(f"Successfully processed {file.filename}")
        
        return jsonify(result)
    
    except Exception as e:
        logger.error(f"OCR processing error: {str(e)}")
        return jsonify({
            'error': 'OCR processing failed',
            'message': str(e)
        }), 500


@app.route('/ocr/batch', methods=['POST'])
def perform_batch_ocr():
    """Batch OCR endpoint for multiple files"""
    try:
        files = request.files.getlist('files')
        
        if not files:
            return jsonify({'error': 'No files provided'}), 400
        
        results = []
        
        for file in files:
            if file.filename == '' or not allowed_file(file.filename):
                results.append({
                    'filename': file.filename,
                    'error': 'Invalid file'
                })
                continue
            
            try:
                # Save and process file
                file_ext = file.filename.rsplit('.', 1)[1].lower()
                temp_file = tempfile.NamedTemporaryFile(
                    delete=False,
                    suffix=f'.{file_ext}',
                    dir=UPLOAD_FOLDER
                )
                file.save(temp_file.name)
                temp_file.close()
                
                # Extract text
                if file_ext == 'pdf':
                    result = extract_text_from_pdf(temp_file.name)
                else:
                    result = extract_text_from_image(temp_file.name)
                
                result['filename'] = file.filename
                results.append(result)
                
                # Clean up
                os.unlink(temp_file.name)
                
            except Exception as e:
                results.append({
                    'filename': file.filename,
                    'error': str(e)
                })
        
        return jsonify({
            'results': results,
            'total': len(files),
            'processed': len([r for r in results if 'error' not in r])
        })
    
    except Exception as e:
        logger.error(f"Batch OCR error: {str(e)}")
        return jsonify({
            'error': 'Batch processing failed',
            'message': str(e)
        }), 500


@app.route('/ocr/languages', methods=['GET'])
def get_languages():
    """Get available OCR languages"""
    try:
        languages = pytesseract.get_languages()
        return jsonify({
            'languages': languages,
            'default': 'eng'
        })
    except Exception as e:
        return jsonify({
            'error': 'Could not retrieve languages',
            'message': str(e)
        }), 500


if __name__ == '__main__':
    logger.info("Starting OCR Service on port 8080")
    app.run(host='0.0.0.0', port=8080, debug=False)
