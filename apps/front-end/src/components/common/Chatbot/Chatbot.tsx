import React, { useEffect } from 'react';
import { Widget, addResponseMessage } from 'react-chat-widget-react-18';
import 'react-chat-widget-react-18/lib/styles.css';
import { themes } from '../../styles/theme';
// Function to convert a string to Unicode escape sequences (if needed)
const convertToUnicode = (str: string): string => {
  return str.split('').map(char => '\\u' + ('0000' + char.charCodeAt(0).toString(16)).slice(-4)).join('');
};

// Function to convert Unicode escape sequences back to a normal string
const convertFromUnicode = (unicodeStr: string): string => {
  return unicodeStr.replace(/\\u[\dA-F]{4}/gi, (match) => {
    return String.fromCharCode(parseInt(match.replace('\\u', ''), 16));
  });
};

// Clean the input by removing unwanted characters (Unicode, newlines, extra spaces)
const cleanText = (text: string): string => {
  // Decode unicode escape sequences
  let cleanedText:any = convertFromUnicode(text);

  // Remove unwanted special characters (e.g., extra spaces, newlines)
  cleanedText = cleanedText.replace("\\n\\n"," ")       
    .trim();                        

  return cleanedText;
};

const Chatbot: React.FC = () => {
  useEffect(() => {
     // Dynamically create a style element
  const style = document.createElement('style');
  style.innerHTML = `
    /* Custom styles for the chatbot widget */
    /* Customize the launcher icon background color */
    .rcw-launcher {
      background-color: ${(props) => props.theme.colors.background} !important;  /* Custom background color */
      width: 60px !important;  /* Size of the icon */
      height: 60px !important;  /* Size of the icon */
      border-radius: 50% !important; /* Make the icon circular */
      box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2) !important; /* Add shadow to the icon */
    }

    /* Change background color on hover */
    .rcw-launcher:hover {
      background-color: ${(props) => props.theme.colors.background} !important; /* Hover color */
    }

   
    .rcw-launcher .rcw-launcher-icon {
      font-size: 28px !important; /* Adjust icon size */
      color: white !important; /* Set icon color */
    }
      
     .rcw-conversation-container .rcw-header {
    background-color: ${(props) => props.theme.colors.background};
    border-radius: 10px 10px 0 0;
    color: #fff;
    display: flex;
    flex-direction: column;
    text-align: left;
    padding-left: 30px;
    height: 90px;
         }
  `;

    document.head.appendChild(style);
    addResponseMessage('Hi there, how can i Help you Today');
  }, []);

  const handleNewUserMessage = async (newMessage: string): Promise<void> => {
    addResponseMessage('Thinking...');

    try {
      // Make an API call using the new message from the user
      const response = await fetch(import.meta.env.VITE_CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: newMessage,  // Send the new user message to the backend API
        }),
      });

      const data = await response.json();
      console.log(data);

      // Assuming the API returns a 'body.response' with text
      if (data && data.body && data.body.response) {
        const responseText = data.body.response;

        // Clean the response text
        const cleanedResponse = cleanText(responseText);
        console.log("Cleaned Response: ", cleanedResponse);

        // Add the cleaned response to the chat
        cleanedResponse.split('\\n\\n').forEach((line)=>addResponseMessage(line.split("\\n").join(",")))
      } else {
        addResponseMessage('Sorry, I could not fetch the information.'); // Handle missing data
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      addResponseMessage('Sorry, there was an error fetching the data.');
    }
  };

  return (
    <div className="App">
      <Widget
        handleNewUserMessage={handleNewUserMessage} // Handle user messages
        title={import.meta.env.VITE_CHAT_TITLE} // Using environment variable for dynamic title
        subtitle=""
       
        
      />
    </div>
  );
};

export default Chatbot;
