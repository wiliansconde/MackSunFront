/* A ajuda dos exemplos de codigo, na lista e na edicao. */
import { PORTAL } from './common.js';

export const CODES_HELP = {
    title: 'How to publish a code example', intro: 'Python that helps a researcher to open and use the files. It appears in Code examples and in Columns and file format, next to the instrument.',
    steps: ['Choose Add example.', 'Choose the instrument and the format.', 'Write a title that says what the code does.', 'Paste the code, after running it on a real file.', 'Look at the preview and save.'],
    items: [
        ['What makes a good example?', 'It is short, runs without changes in a file downloaded from the portal, and does one thing: read, plot or compare.'],
        ['How do I write the title?', 'Start with a verb: "Read a 1 s CSV file", "Plot the signal of one channel".'],
        ['Which format do I choose?', 'The format of the file that the code opens.']],
    tech: [['Where is it saved?', PORTAL('code_examples')], ['Which fields?', 'instrument, format, title, description, code, author'], ['Who is the author?', 'Your name, filled in by the portal']],
    know: [['Does the portal test the code?', 'No. Run it before publishing. If the columns of the files change, correct the example.'], ['Can one example serve several instruments?', 'Yes. Mark all of them.']]
};
